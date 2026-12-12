using Abp.Authorization;
using Abp.Domain.Repositories;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Harvests;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Sales;

/// <summary>One sale of the printed harvest, with only its lines from that harvest (DEC-82).</summary>
public class TallyPrintSaleDto
{
    public Guid SaleId { get; set; }
    public string DispatchReceiptNo { get; set; }
    public DateOnly SaleDate { get; set; }
    public Guid CustomerId { get; set; }
    public string CustomerName { get; set; }
    public string CustomerAddress { get; set; }
    public List<SaleLineDto> Lines { get; set; } = new();
    public decimal Kg { get; set; }
    public decimal Amount { get; set; }
}

/// <summary>The printable Harvest Tally Sheet (DEC-82, DEC-231): the harvest, its containers and sample, and its sales when allowed.</summary>
public class TallyPrintDto
{
    public HarvestDto Harvest { get; set; }
    public string FarmName { get; set; }
    public string FarmAddress { get; set; }
    public string FarmContact { get; set; }

    /// <summary>The fry source of the harvest's batch (DEC-252), printed beside the lot code so the paper sheet traces back on its own.</summary>
    public string HatcheryName { get; set; }

    public string FryReceiptNo { get; set; }

    public string SfscNo { get; set; }

    /// <summary>False when the user cannot see sales; the price block is then left blank to fill in by hand.</summary>
    public bool ShowsSales { get; set; }

    public List<TallyPrintSaleDto> Sales { get; set; } = new();
}

/// <summary>
/// Printable harvest tally sheet and customer filter options for harvests (DEC-82, DEC-231).
/// </summary>
[AbpAuthorize(PermissionNames.Harvests)]
public class TallySheetAppService : CapstoneAppServiceBase
{
    private readonly HarvestAppService _harvestService;
    private readonly SaleAppService _saleService;
    private readonly IRepository<Sale, Guid> _sales;
    private readonly IRepository<Resources.Customer, Guid> _customers;
    private readonly IRepository<SaleLine, Guid> _saleLines;
    private readonly IRepository<Production.PondBatch, Guid> _batches;

    public TallySheetAppService(HarvestAppService harvestService, SaleAppService saleService, IRepository<Sale, Guid> sales,
        IRepository<Resources.Customer, Guid> customers, IRepository<SaleLine, Guid> saleLines, IRepository<Production.PondBatch, Guid> batches)
    {
        _batches = batches;
        _saleLines = saleLines;
        _customers = customers;
        _harvestService = harvestService;
        _saleService = saleService;
        _sales = sales;
    }

    /// <summary>Customers for the Harvests list customer filter, without requiring the Customers permission.</summary>
    public virtual async Task<List<LookupDto>> GetCustomerOptions()
    {
        return await _customers.GetAll().AsNoTracking().OrderBy(b => b.Name)
            .Select(b => new LookupDto { Id = b.Id, Name = b.Name, IsActive = b.IsActive }).ToListAsync();
    }

    /// <summary>
    /// The printable tally sheet for a harvest (DEC-82, DEC-231). Sales are included only for users who can see sales.
    /// </summary>
    public virtual async Task<TallyPrintDto> GetPrint(Guid harvestId)
    {
        var harvest = await _harvestService.Get(harvestId);
        var profile = await Farm.GetProfileAsync();
        var dto = new TallyPrintDto
        {
            Harvest = harvest, FarmName = profile.FarmName, FarmAddress = profile.FormatAddress(),
            FarmContact = string.Join(" · ", new[] { profile.ContactName, profile.ContactPhone }.Where(x => !string.IsNullOrWhiteSpace(x))),
            ShowsSales = await IsGrantedAsync(PermissionNames.Sales),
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
}
