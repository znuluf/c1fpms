using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Domain;
using Capstone.Harvests;
using Capstone.Production.Dto;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Sales;

/// <summary>
/// The sale half of a tally sheet (DEC-81): one pricing for the whole harvest (DEC-82, DEC-191).
/// </summary>
public class TallySaleInput
{
    /// <summary>Empty = the harvest's date.</summary>
    public DateOnly? SaleDate { get; set; }

    [StringLength(Sale.MaxTextLength)]
    public string PaymentTerms { get; set; }

    public DateOnly? DueDate { get; set; }

    [Range(0, 100000000, ErrorMessage = "Price per kg cannot be negative.")]
    public decimal PricePerKg { get; set; }

    public PriceMethod PriceMethod { get; set; } = PriceMethod.Fixed;

    [Range(0, 100000000, ErrorMessage = "The base price cannot be negative.")]
    public decimal? BasePricePerKg { get; set; }

    [Range(0.01, 60, ErrorMessage = "The base grams must be between 0.01 and 60 g.")]
    public decimal? BaseGrams { get; set; }

    [Range(0, 1000000, ErrorMessage = "The step per gram cannot be negative.")]
    public decimal? StepPerG { get; set; }

    [Range(0.01, 60, ErrorMessage = "The pricing ABW must be between 0.01 and 60 g.")]
    public decimal? PriceAbwG { get; set; }

    public PaymentInput InitialPayment { get; set; }
}

public class SaveTallySheetInput
{
    [Required]
    public SaveHarvestInput Harvest { get; set; }

    [Required]
    public TallySaleInput Sale { get; set; }
}

public class TallySheetResultDto
{
    public HarvestDto Harvest { get; set; }
    public SaleDto Sale { get; set; }
    public List<WarningDto> Warnings { get; set; } = new();
}

/// <summary>One sale of the printed harvest, with only its lines from that harvest (DEC-82).</summary>
public class TallyPrintSaleDto
{
    public Guid SaleId { get; set; }
    public string DispatchReceiptNo { get; set; }
    public DateOnly SaleDate { get; set; }

    /// <summary>The sale's customer, so the sheet can tell it from the harvest's customer by id, not by name (DEC-85 step 6).</summary>
    public Guid CustomerId { get; set; }
    public string CustomerName { get; set; }
    public string CustomerAddress { get; set; }
    public List<SaleLineDto> Lines { get; set; } = new();
    public decimal Kg { get; set; }
    public decimal Amount { get; set; }
}

/// <summary>The printable Harvest Tally Sheet (DEC-82): the harvest, its crates and sample, and its sales when allowed.</summary>
public class TallyPrintDto
{
    public HarvestDto Harvest { get; set; }
    public string FarmName { get; set; }
    public string FarmAddress { get; set; }
    public string FarmContact { get; set; }
    public string CustomerName { get; set; }
    public string CustomerAddress { get; set; }

    /// <summary>The fry source of the harvest's batch (DEC-252), printed beside the lot code so the paper sheet traces back on its own.</summary>
    public string HatcheryName { get; set; }

    public string FryReceiptNo { get; set; }

    public string SfscNo { get; set; }

    /// <summary>False when the user cannot see sales; the price block is then left blank to fill in by hand.</summary>
    public bool ShowsSales { get; set; }

    public List<TallyPrintSaleDto> Sales { get; set; } = new();
}

/// <summary>What a customer usually decides, learned from their last harvest and sale (DEC-81). Every value is a suggestion.</summary>
public class CustomerHarvestDefaultsDto
{
    /// <summary>The crate type used most on the customer's last harvest; null when none.</summary>
    public Guid? ContainerTypeId { get; set; }

    public string PaymentTerms { get; set; }
}

/// <summary>
/// Tally sheet entry (DEC-81): the common case of one customer per harvest, recorded once like the paper sheet. One save
/// creates the harvest and its sale in one unit of work; after that they are ordinary records, edited separately. A
/// harvest split between customers or kept at different prices uses the separate Harvest and Sale screens.
/// </summary>
[AbpAuthorize(PermissionNames.Harvests)]
public class TallySheetAppService : CapstoneAppServiceBase
{
    private readonly HarvestAppService _harvestService;
    private readonly SaleAppService _saleService;
    private readonly IRepository<Harvest, Guid> _harvests;
    private readonly IRepository<Sale, Guid> _sales;
    private readonly IRepository<Resources.Customer, Guid> _customers;
    private readonly IRepository<SaleLine, Guid> _saleLines;
    private readonly IRepository<Production.PondBatch, Guid> _batches;

    public TallySheetAppService(HarvestAppService harvestService, SaleAppService saleService, IRepository<Harvest, Guid> harvests, IRepository<Sale, Guid> sales,
        IRepository<Resources.Customer, Guid> customers, IRepository<SaleLine, Guid> saleLines, IRepository<Production.PondBatch, Guid> batches)
    {
        _batches = batches;
        _saleLines = saleLines;
        _customers = customers;
        _harvestService = harvestService;
        _saleService = saleService;
        _harvests = harvests;
        _sales = sales;
    }

    /// <summary>
    /// Customers for the harvest form's "Name of Customer": anyone who records harvests can pick one, without the Customers
    /// permission. Inactive customers are included so an older harvest still shows its customer.
    /// </summary>
    public virtual async Task<List<LookupDto>> GetCustomerOptions()
    {
        return await _customers.GetAll().AsNoTracking().OrderBy(b => b.Name)
            .Select(b => new LookupDto { Id = b.Id, Name = b.Name, IsActive = b.IsActive }).ToListAsync();
    }

    /// <summary>
    /// Suggestions for a harvest for this customer. The harvest form uses only the container used most on their last harvest;
    /// the payment terms are returned but not used there.
    /// </summary>
    public virtual async Task<CustomerHarvestDefaultsDto> GetCustomerDefaults(Guid customerId)
    {
        var dto = new CustomerHarvestDefaultsDto();
        var last = await _harvests.GetAll().AsNoTracking().Include(h => h.Crates)
            .Where(h => h.CustomerId == customerId).OrderByDescending(h => h.HarvestedAtUtc).FirstOrDefaultAsync();
        if (last != null)
        {
            dto.ContainerTypeId = last.Crates.Where(c => c.ContainerTypeId.HasValue).GroupBy(c => c.ContainerTypeId)
                .OrderByDescending(g => g.Count()).Select(g => g.Key).FirstOrDefault();
        }

        if (await IsGrantedAsync(PermissionNames.Sales))
        {
            dto.PaymentTerms = await _sales.GetAll().AsNoTracking().Where(s => s.CustomerId == customerId && s.PaymentTerms != null)
                .OrderByDescending(s => s.SaleDate).ThenByDescending(s => s.CreationTime).Select(s => s.PaymentTerms).FirstOrDefaultAsync();
        }

        return dto;
    }

    /// <summary>
    /// The printable tally sheet for a harvest (DEC-82). Works for any harvest, with or without a customer or a sale; the sales
    /// are included only for users who can see sales.
    /// </summary>
    public virtual async Task<TallyPrintDto> GetPrint(Guid harvestId)
    {
        var harvest = await _harvestService.Get(harvestId);
        var profile = await Farm.GetProfileAsync();
        var customer = harvest.CustomerId.HasValue ? await _customers.GetAll().AsNoTracking().FirstOrDefaultAsync(b => b.Id == harvest.CustomerId.Value) : null;
        var dto = new TallyPrintDto
        {
            Harvest = harvest, FarmName = profile.FarmName, FarmAddress = profile.FormatAddress(),
            FarmContact = string.Join(" · ", new[] { profile.ContactName, profile.ContactPhone }.Where(x => !string.IsNullOrWhiteSpace(x))),
            CustomerName = customer?.Name, CustomerAddress = customer?.Address, ShowsSales = await IsGrantedAsync(PermissionNames.Sales),
        };
        var source = await _batches.GetAll().AsNoTracking().Where(b => b.Id == harvest.BatchId)
            .Select(b => new { Hatchery = b.Cycle.FryDelivery.Hatchery.Name, b.Cycle.FryDelivery.FryReceiptNo, b.Cycle.FryDelivery.SfscNo })
            .FirstOrDefaultAsync();
        dto.HatcheryName = source?.Hatchery;
        dto.FryReceiptNo = source?.FryReceiptNo;
        dto.SfscNo = source?.SfscNo;
        if (!dto.ShowsSales)
        {
            return dto;
        }

        var saleIds = await (from l in _saleLines.GetAll()
                             join s in _sales.GetAll() on l.SaleId equals s.Id
                             where l.HarvestId == harvestId
                             select s.Id).Distinct().ToListAsync();
        foreach (var id in saleIds)
        {
            var sale = await _saleService.Get(id);
            var lines = sale.Lines.Where(l => l.HarvestId == harvestId).ToList();
            dto.Sales.Add(new TallyPrintSaleDto
            {
                SaleId = sale.Id, DispatchReceiptNo = sale.DispatchReceiptNo, SaleDate = sale.SaleDate, CustomerId = sale.CustomerId, CustomerName = sale.CustomerName, CustomerAddress = sale.CustomerAddress, Lines = lines,
                Kg = lines.Sum(l => l.Kg), Amount = lines.Sum(l => l.Amount),
            });
        }

        dto.Sales = dto.Sales.OrderBy(x => x.SaleDate).ThenBy(x => x.DispatchReceiptNo).ToList();
        return dto;
    }

    /// <summary>Saves the harvest and its sale together; if the sale cannot be saved, neither is.</summary>
    [AbpAuthorize(PermissionNames.Harvests_Create, PermissionNames.Sales, RequireAllPermissions = true)]
    public virtual async Task<TallySheetResultDto> Save(SaveTallySheetInput input)
    {
        var h = input.Harvest;
        var s = input.Sale;
        if (h.Id.HasValue)
        {
            throw new UserFriendlyException("A tally sheet records a new harvest. Edit a saved harvest and its sale on their own pages.");
        }

        if (!h.CustomerId.HasValue)
        {
            throw new UserFriendlyException("Choose the customer.");
        }

        // Checked before anything is saved, so a bad price does not leave a harvest without its sale.
        if (!Enum.IsDefined(s.PriceMethod))
        {
            throw new UserFriendlyException("Choose how the price was agreed.");
        }

        if (s.PriceMethod == PriceMethod.BaseGrams && (!s.BasePricePerKg.HasValue || !s.BaseGrams.HasValue || !s.StepPerG.HasValue))
        {
            throw new UserFriendlyException("Enter the base grams, the price at the base and the amount per gram above.");
        }

        if (s.PriceMethod == PriceMethod.BaseGrams && !s.PriceAbwG.HasValue && !h.AbwG.HasValue && !h.AbwSampleWeightG.HasValue)
        {
            throw new UserFriendlyException("Enter the ABW sample or the ABW the price is based on.");
        }

        if (s.PriceMethod == PriceMethod.BaseGrams && s.BaseGrams.HasValue)
        {
            var effectiveAbw = s.PriceAbwG
                ?? (h.AbwSampleWeightG.HasValue && h.AbwSamplePieces is > 0
                    ? Production.IndicatorCalculator.Abw(h.AbwSampleWeightG.Value, h.AbwSamplePieces.Value)
                    : h.AbwG);
            if (effectiveAbw.HasValue && Math.Round(effectiveAbw.Value, 2, MidpointRounding.AwayFromZero) < s.BaseGrams.Value)
            {
                throw new UserFriendlyException($"The ABW ({effectiveAbw:0.##} g) is below Base-{s.BaseGrams:0.##}. Check the harvest ABW or the base grams.");
            }
        }

        var harvest = await _harvestService.Create(h);
        var zone = await Farm.GetTimeZoneAsync();
        var saleDate = s.SaleDate ?? FarmClock.LocalDate(harvest.HarvestedAtUtc, zone);
        // The kg not set aside as not sold become one sale line with the agreed terms.
        var toSell = harvest.UnaccountedKg;
        var sale = await _saleService.Create(new SaveSaleInput
        {
            // The sale of a tally sheet shares the harvest's request id, so a retry returns both (DEC-133).
            ClientRequestId = h.ClientRequestId,
            CustomerId = h.CustomerId.Value, SaleDate = saleDate, PaymentTerms = s.PaymentTerms, DueDate = s.DueDate, InitialPayment = s.InitialPayment,
            // One customer took the whole harvest, so every crate is on this sale (DEC-86).
            Crates = harvest.Crates.Select(c => new SaleCrateInput { HarvestId = harvest.Id, CrateNo = c.CrateNo }).ToList(),
            Lines = toSell <= 0 ? new List<SaleLineInput>() : new List<SaleLineInput>
            {
                new()
                {
                    HarvestId = harvest.Id, Kg = toSell, PriceMethod = s.PriceMethod, PricePerKg = s.PricePerKg,
                    BasePricePerKg = s.BasePricePerKg, BaseGrams = s.BaseGrams, StepPerG = s.StepPerG, PriceAbwG = s.PriceAbwG,
                },
            },
        });

        var saved = await _harvestService.Get(harvest.Id);
        return new TallySheetResultDto
        {
            Harvest = saved, Sale = sale,
            Warnings = harvest.Warnings.Concat(sale.Warnings).GroupBy(w => w.Message).Select(g => g.First()).ToList(),
        };
    }
}
