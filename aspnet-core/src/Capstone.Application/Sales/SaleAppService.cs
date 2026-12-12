using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Production.Dto;
using Capstone.Compliance;
using Capstone.Domain;
using Capstone.Farms;
using System.Text.Json;
using Capstone.Harvests;
using Capstone.Production;
using Capstone.ReferenceData;
using Capstone.Resources;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Sales;

/// <summary>A page of sales plus the totals of every sale that matches the filter.</summary>
public class SalePageDto : PagedResultDto<SaleDto>
{
    public decimal TotalKg { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal TotalPaid { get; set; }
    public decimal TotalBalance { get; set; }
    public int OverdueCount { get; set; }
}

public class SaleLineInput
{
    /// <summary>The harvest the kg are sold from (DEC-191).</summary>
    public Guid HarvestId { get; set; }

    [Range(0.001, 100000000, ErrorMessage = "Kg must be greater than zero.")]
    public decimal Kg { get; set; }

    [Range(0, 100000000, ErrorMessage = "The customer's accepted kg cannot be negative.")]
    public decimal? CustomerAcceptedKg { get; set; }

    [Range(0, 100000000, ErrorMessage = "Price per kg cannot be negative.")]
    public decimal PricePerKg { get; set; }

    /// <summary>Fixed (default) or BaseGrams (DEC-80). With BaseGrams the three terms are required.</summary>
    public PriceMethod PriceMethod { get; set; } = PriceMethod.Fixed;

    [Range(0, 100000000, ErrorMessage = "The base price cannot be negative.")]
    public decimal? BasePricePerKg { get; set; }

    [Range(0.01, 60, ErrorMessage = "The base grams must be between 0.01 and 60 g.")]
    public decimal? BaseGrams { get; set; }

    [Range(0, 1000000, ErrorMessage = "The step per gram cannot be negative.")]
    public decimal? StepPerG { get; set; }

    /// <summary>The ABW the price uses; empty takes the harvest's sampled ABW.</summary>
    [Range(0.01, 60, ErrorMessage = "The pricing ABW must be between 0.01 and 60 g.")]
    public decimal? PriceAbwG { get; set; }

}

/// <summary>
/// A customer's pricing from their latest priced (non-fixed) sale line, to prefill a new sale (DEC-80, DEC-82); when there is
/// none, the customer's active price table. Only the fields of the method are set.
/// </summary>
public class CustomerPriceTermsDto
{
    public PriceMethod PriceMethod { get; set; } = PriceMethod.BaseGrams;
    public decimal? BasePricePerKg { get; set; }
    public decimal? BaseGrams { get; set; }
    public decimal? StepPerG { get; set; }

    /// <summary>DEC-267: the price chosen on the customer's page, when it is still one of the farm's; it comes first.</summary>
    public Guid? DefaultPriceTermsId { get; set; }
}

public class PaymentInput
{
    public DateOnly PaidOn { get; set; }

    [Range(0.01, 1000000000, ErrorMessage = "A payment must be greater than zero.")]
    public decimal Amount { get; set; }

    [StringLength(50)]
    public string Method { get; set; }

    [StringLength(SalePayment.MaxTextLength)]
    public string Note { get; set; }
}

public class AddPaymentInput : PaymentInput
{
    public Guid SaleId { get; set; }

    /// <summary>A retry of this payment submission returns its saved sale instead of adding another payment (DEC-133).</summary>
    public Guid? ClientRequestId { get; set; }
}

public class SaveSaleInput
{
    /// <summary>New sales: one id per form; a retry with the same id returns the saved sale (DEC-133).</summary>
    public Guid? ClientRequestId { get; set; }

    /// <summary>Corrections: the version the page loaded; a stale one is refused (DEC-133).</summary>
    public string RowVersion { get; set; }

    public Guid? Id { get; set; }
    public Guid CustomerId { get; set; }
    public DateOnly SaleDate { get; set; }

    [StringLength(Sale.MaxTextLength)]
    public string PaymentTerms { get; set; }

    public DateOnly? DueDate { get; set; }

    public List<SaleLineInput> Lines { get; set; } = new();

    /// <summary>
    /// The crates dispatched on this sale (DEC-86), from the tallies of the harvests it sells from. Optional: null leaves
    /// the sale's crates as they are; a list (even empty) replaces them.
    /// </summary>
    public List<SaleCrateInput> Crates { get; set; }

    /// <summary>
    /// The boxes handed over (DEC-228), in groups. Optional: null leaves the sale's boxes as they are; a list (even empty)
    /// replaces them.
    /// </summary>
    public List<SaleBoxInput> Boxes { get; set; }

    /// <summary>Create only: a payment received with the sale.</summary>
    public PaymentInput InitialPayment { get; set; }
}

/// <summary>One crate of a harvest's tally, named by its number on that harvest.</summary>
public class SaleCrateInput
{
    public Guid HarvestId { get; set; }
    public int CrateNo { get; set; }

    /// <summary>DEC-235: the kg the customer received in it; null or the tally's kg means the same as the harvest tally.</summary>
    public decimal? Kg { get; set; }
}

/// <summary>DEC-235: the customer's kg for the containers of a sale, entered on the sale's page.</summary>
public class SetSaleCrateKgInput
{
    public Guid SaleId { get; set; }

    /// <summary>The version the page loaded; a stale one is refused (DEC-133).</summary>
    public string RowVersion { get; set; }

    /// <summary>The containers whose kg is given; a container left out keeps its kg. Kg null means the harvest tally's.</summary>
    public List<SaleCrateInput> Crates { get; set; } = new();
}

/// <summary>A group of boxes of one container handed over on a sale (DEC-228).</summary>
public class SaleBoxInput
{
    /// <summary>The farm's or the customer's box; null for a plain box with no type set up, recorded as "Box".</summary>
    public Guid? ContainerTypeId { get; set; }
    public int Count { get; set; }
    public decimal Kg { get; set; }
}

/// <summary>A container the sale form offers for boxes (DEC-228).</summary>
public class SaleBoxOptionDto
{
    public Guid Id { get; set; }
    public string Name { get; set; }
    public string Kind { get; set; }
    public decimal? NominalKg { get; set; }

    /// <summary>The customer whose box it is; null for the farm's own.</summary>
    public Guid? CustomerId { get; set; }
}

public class SaleBoxDto
{
    public int RowNo { get; set; }
    public Guid? ContainerTypeId { get; set; }
    public string ContainerName { get; set; }
    public int Count { get; set; }
    public decimal Kg { get; set; }
}

/// <summary>A crate dispatched on a sale, for the crate tally on the dispatch receipt (DEC-86).</summary>
public class SaleCrateDto
{
    public Guid HarvestId { get; set; }
    public string LotCode { get; set; }
    public int CrateNo { get; set; }

    /// <summary>Net shrimp kg on this sale: the customer's weight when one was entered, else the harvest tally's (DEC-235).</summary>
    public decimal Kg { get; set; }

    /// <summary>The harvest tally's net kg for the container.</summary>
    public decimal HarvestKg { get; set; }

    public string ContainerName { get; set; }
    public decimal? TareKg { get; set; }
    public decimal? GrossKg { get; set; }
}

public class VoidSaleInput
{
    public Guid Id { get; set; }

    [Required, StringLength(Sale.MaxTextLength)]
    public string Reason { get; set; }
}

public class SaleLineDto
{
    public Guid Id { get; set; }
    public Guid HarvestId { get; set; }
    public DateTime HarvestedAtUtc { get; set; }
    /// <summary>The harvest's sampled ABW and type, for the customer's tally sheet (DEC-86).</summary>
    public decimal? HarvestAbwG { get; set; }

    /// <summary>The harvest's ABW sample (grams weighed, pieces counted), printed beside the ABW on the dispatch receipt (DEC-231).</summary>
    public decimal? HarvestAbwSampleWeightG { get; set; }
    public int? HarvestAbwSamplePieces { get; set; }
    public HarvestType? HarvestType { get; set; }
    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public string PondCode { get; set; }
    public string CycleCode { get; set; }

    /// <summary>The harvest's lot code (DEC-83).</summary>
    public string LotCode { get; set; }

    public decimal Kg { get; set; }
    public decimal? CustomerAcceptedKg { get; set; }

    public decimal PricePerKg { get; set; }
    public decimal Amount { get; set; }

    public PriceMethod PriceMethod { get; set; }
    public decimal? BasePricePerKg { get; set; }
    public decimal? BaseGrams { get; set; }
    public decimal? StepPerG { get; set; }
    public decimal? PriceAbwG { get; set; }
}

public class SalePaymentDto
{
    public Guid Id { get; set; }
    public DateOnly PaidOn { get; set; }
    public decimal Amount { get; set; }
    public string Method { get; set; }
    public string Note { get; set; }
    public string RecordedBy { get; set; }
}

public class SaleDto
{
    public string RowVersion { get; set; }
    public Guid Id { get; set; }
    public string DispatchReceiptNo { get; set; }
    public Guid CustomerId { get; set; }
    public string CustomerName { get; set; }
    public string CustomerContact { get; set; }
    public string CustomerPhone { get; set; }
    public string CustomerAddress { get; set; }
    public DateOnly SaleDate { get; set; }
    public string PaymentTerms { get; set; }
    public DateOnly? DueDate { get; set; }
    public PaymentStatus PaymentStatus { get; set; }
    public bool IsOverdue { get; set; }
    public decimal Total { get; set; }
    public decimal Paid { get; set; }
    public decimal Balance { get; set; }

    /// <summary>Paid more than the total (shown, not blocked).</summary>
    public decimal Overpaid { get; set; }

    public decimal TotalKg { get; set; }
    public decimal? TotalCustomerKg { get; set; }
    public List<SaleLineDto> Lines { get; set; } = new();
    public List<SalePaymentDto> Payments { get; set; } = new();
    public string RecordedBy { get; set; }
    public DateTime CreationTime { get; set; }

    /// <summary>Batches and harvests on the sale, for the list ("P-01 · B-2026-01-P01").</summary>
    public string Batches { get; set; }

    // Printable dispatch receipt header
    public string FarmName { get; set; }
    public string FarmAddress { get; set; }
    public string FarmContact { get; set; }

    /// <summary>The farm's BFAR registration number from a current permit record (DEC-55).</summary>
    public string BfarRegistrationNo { get; set; }

    /// <summary>SFSC numbers of the fry deliveries behind the sold batches, for the dispatch receipt (DEC-70). Detail only.</summary>
    public string SfscNos { get; set; }

    /// <summary>Current records of the document types marked "Show on printouts" (DEC-215).</summary>
    public List<PrintedDocumentDto> PrintedDocuments { get; set; } = new();

    /// <summary>D-18 notice shown on the printable record.</summary>
    public string DocumentNotice { get; set; } = "Dispatch receipt for the farm's records. This is not an official receipt or invoice.";

    public List<WarningDto> Warnings { get; set; } = new();

    /// <summary>The crates dispatched on this sale, by harvest then crate number (DEC-86). Filled for a single sale only.</summary>
    public List<SaleCrateDto> Crates { get; set; } = new();

    /// <summary>The boxes handed over, in groups, in the order entered (DEC-228).</summary>
    public List<SaleBoxDto> Boxes { get; set; } = new();
}

/// <summary>A harvest with kg left to sell (DEC-191).</summary>
public class SellableLineDto
{
    public Guid HarvestId { get; set; }
    public DateTime HarvestedAtUtc { get; set; }
    public DateOnly HarvestDate { get; set; }
    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public string PondCode { get; set; }

    /// <summary>The harvest's total kg.</summary>
    public decimal Kg { get; set; }
    public decimal SoldKg { get; set; }

    /// <summary>Kilograms still available to sell after all sales and not-sold dispositions.</summary>
    public decimal HarvestAvailableKg { get; set; }

    /// <summary>The harvest's sampled ABW, the default ABW for Base-[grams] pricing (DEC-80, DEC-210).</summary>
    public decimal? HarvestAbwG { get; set; }

    /// <summary>The harvest's lot code (DEC-83).</summary>
    public string LotCode { get; set; }

    /// <summary>The customer the harvest was for, to prefill "Sell this harvest" (DEC-81).</summary>
    public Guid? HarvestCustomerId { get; set; }

}

public class GetSalesInput : PagedInput
{
    public Guid? CustomerId { get; set; }
    public Guid? BatchId { get; set; }

    /// <summary>The sales of one harvest (DEC-158), for the harvest's page.</summary>
    public Guid? HarvestId { get; set; }

    public PaymentStatus? PaymentStatus { get; set; }
    public bool OverdueOnly { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
}

/// <summary>
/// Harvest sales and dispatch receipts (Ref 7.3, step E). A sale sells kg from a harvest (DEC-158, DEC-191); the amount uses the customer's accepted kg when given (DEC-67). Payments are separate rows and can be recorded
/// after the batch and cycle are closed. A voided sale keeps its dispatch receipt number.
/// </summary>
[AbpAuthorize(PermissionNames.Sales)]
public class SaleAppService : CapstoneAppServiceBase
{
    private readonly IRepository<Sale, Guid> _sales;
    private readonly IRepository<SaleLine, Guid> _lines;
    private readonly IRepository<SalePayment, Guid> _payments;
    private readonly IRepository<Harvest, Guid> _harvests;
    private readonly IRepository<Customer, Guid> _customers;
    private readonly PrintedDocuments _printedDocuments;
    private readonly INumberSequenceGenerator _sequences;
    private readonly FarmStandardsProvider _standards;
    private readonly IRepository<HarvestCrate, Guid> _crates;
    private readonly IRepository<PondBatch, Guid> _batches;
    private readonly IRepository<SaleBox, Guid> _boxes;
    private readonly IRepository<ContainerType, Guid> _containers;

    public SaleAppService(IRepository<Sale, Guid> sales, IRepository<SaleLine, Guid> lines, IRepository<SalePayment, Guid> payments,
        IRepository<Harvest, Guid> harvests, IRepository<Customer, Guid> customers,
        PrintedDocuments printedDocuments, INumberSequenceGenerator sequences, FarmStandardsProvider standards,
        IRepository<HarvestCrate, Guid> crates, IRepository<PondBatch, Guid> batches,
        IRepository<SaleBox, Guid> boxes, IRepository<ContainerType, Guid> containers)
    {
        _boxes = boxes;
        _containers = containers;
        _sales = sales;
        _lines = lines;
        _payments = payments;
        _harvests = harvests;
        _crates = crates;
        _batches = batches;
        _customers = customers;
        _printedDocuments = printedDocuments;
        _sequences = sequences;
        _standards = standards;
    }

    private static readonly string[] SaleSortKeys = { "saleDate", "dispatchReceiptNo", "customerName", "total", "paid", "balance", "paymentStatus", "totalKg", "dueDate" };

    /// <summary>
    /// One page of sales (AC-27) with the totals of every matching sale. Payment status and Overdue are computed from the
    /// payments, so the matching sales are worked out first and then cut into pages.
    /// Sort keys: saleDate (default, newest first), dispatchReceiptNo, customerName, total, paid, balance, paymentStatus.
    /// </summary>
    public virtual async Task<SalePageDto> GetAll(GetSalesInput input)
    {
        var matching = await FilteredAsync(input);
        var sort = SortSpec.Parse(input.Sorting, SaleSortKeys, "saleDate", true);
        IOrderedEnumerable<SaleDto> ordered = sort.Key switch
        {
            "dispatchReceiptNo" => sort.Apply(matching, s => s.DispatchReceiptNo ?? string.Empty),
            "customerName" => sort.Apply(matching, s => s.CustomerName ?? string.Empty),
            "total" => sort.Apply(matching, s => s.Total),
            "paid" => sort.Apply(matching, s => s.Paid),
            "balance" => sort.Apply(matching, s => s.Balance),
            "paymentStatus" => sort.Apply(matching, s => (int)s.PaymentStatus),
            "totalKg" => sort.Apply(matching, s => s.TotalKg),
            // Sales with no due date sort after those with one, whichever way the dates run.
            "dueDate" => matching.OrderBy(s => s.DueDate.HasValue ? 0 : 1).ThenBy(s => sort.Descending ? -(s.DueDate ?? default).DayNumber : (s.DueDate ?? default).DayNumber),
            _ => sort.Apply(matching, s => s.SaleDate),
        };
        var list = ordered.ThenByDescending(s => s.CreationTime).ToList();
        var page = list.ToPage(input);
        return new SalePageDto
        {
            TotalCount = page.TotalCount, Items = page.Items,
            TotalKg = list.Sum(s => s.TotalKg), TotalAmount = list.Sum(s => s.Total), TotalPaid = list.Sum(s => s.Paid), TotalBalance = list.Sum(s => s.Balance),
            OverdueCount = list.Count(s => s.IsOverdue),
        };
    }

    /// <summary>Every sale matching the filter, newest first. For CSV export and reports only; not exposed as an API.</summary>
    internal async Task<List<SaleDto>> ListAllAsync(GetSalesInput input) =>
        (await FilteredAsync(input)).OrderByDescending(s => s.SaleDate).ThenByDescending(s => s.CreationTime).ToList();

    private async Task<List<SaleDto>> FilteredAsync(GetSalesInput input)
    {
        var sales = await Query()
            .Where(s => !input.CustomerId.HasValue || s.CustomerId == input.CustomerId)
            .Where(s => !input.From.HasValue || s.SaleDate >= input.From)
            .Where(s => !input.To.HasValue || s.SaleDate <= input.To)
            .OrderByDescending(s => s.SaleDate).ThenByDescending(s => s.CreationTime)
            .ToListAsync();
        var list = await MapAsync(sales, detail: false);
        if (input.BatchId.HasValue)
        {
            list = list.Where(s => s.Lines.Any(l => l.BatchId == input.BatchId)).ToList();
        }

        if (input.HarvestId.HasValue)
        {
            list = list.Where(s => s.Lines.Any(l => l.HarvestId == input.HarvestId)).ToList();
        }

        return list
            .Where(s => SearchText.Matches(input.Search, s.DispatchReceiptNo, s.CustomerName, s.Batches, string.Join(" ", s.Lines.Select(l => l.LotCode)))) // lot code: DEC-83
            .Where(s => !input.PaymentStatus.HasValue || s.PaymentStatus == input.PaymentStatus)
            .Where(s => !input.OverdueOnly || s.IsOverdue)
            .ToList();
    }

    /// <summary>The status code of the overdue count in <see cref="GetPaymentStatusCounts"/>.</summary>
    public const int OverdueCountStatus = 9;

    /// <summary>
    /// Sales per payment status for the toolbar chips and, as status 9, the overdue ones (which are also counted under
    /// Unpaid or Partial). Follows every filter except the payment status and the overdue flag.
    /// </summary>
    public virtual async Task<List<StatusCountDto>> GetPaymentStatusCounts(GetSalesInput input)
    {
        input.PaymentStatus = null;
        input.OverdueOnly = false;
        var all = await FilteredAsync(input);
        var counts = all.GroupBy(s => s.PaymentStatus).Select(g => new StatusCountDto { Status = (int)g.Key, Count = g.Count() }).ToList();
        counts.Add(new StatusCountDto { Status = OverdueCountStatus, Count = all.Count(s => s.IsOverdue) });
        return counts;
    }

    public virtual async Task<SaleDto> Get(Guid id)
    {
        var sale = await Query().FirstOrDefaultAsync(s => s.Id == id) ?? throw new UserFriendlyException("Sale not found.");
        return (await MapAsync(new List<Sale> { sale }, detail: true)).Single();
    }

    /// <summary>Harvests with kg left to sell (plus the harvests already on the sale being edited), oldest first.</summary>
    public virtual async Task<List<SellableLineDto>> GetSellableLines(Guid? saleId)
    {
        var zone = await Farm.GetTimeZoneAsync();
        var harvests = await _harvests.GetAll().AsNoTracking().Include(h => h.Batch).ThenInclude(b => b.Pond).Include(h => h.Disposals).ToListAsync();
        var sold = await SoldByHarvestAsync(harvests.Select(h => h.Id).ToList(), saleId);
        var onSale = saleId.HasValue ? await _lines.GetAll().Where(l => l.SaleId == saleId).Select(l => l.HarvestId).ToListAsync() : new List<Guid>();

        return harvests
            .Select(h =>
            {
                var s = sold.TryGetValue(h.Id, out var kg) ? kg : 0m;
                return new SellableLineDto
                {
                    HarvestId = h.Id, HarvestedAtUtc = h.HarvestedAtUtc, HarvestDate = FarmClock.LocalDate(h.HarvestedAtUtc, zone),
                    BatchId = h.BatchId, BatchCode = h.Batch?.BatchCode, PondCode = h.Batch?.Pond?.PondCode, Kg = h.TotalKg, SoldKg = s,
                    HarvestAvailableKg = Math.Max(0m, h.TotalKg - h.Disposals.Sum(d => d.Kg) - s),
                    HarvestAbwG = h.AbwG, HarvestCustomerId = h.CustomerId, LotCode = h.LotCode,
                };
            })
            .Where(l => l.HarvestAvailableKg > 0m || onSale.Contains(l.HarvestId))
            .OrderBy(l => l.HarvestedAtUtc)
            .ToList();
    }

    /// <summary>The farm's active Base-[grams] prices, offered on a sale (DEC-210).</summary>
    public virtual async Task<List<BaseGramsPriceDto>> GetBaseGramsPrices()
    {
        var settings = await Farm.GetSettingsAsync();
        try
        {
            return (JsonSerializer.Deserialize<List<BaseGramsPriceDto>>(settings.BaseGramsPricesJson ?? "[]") ?? new())
                .Where(x => x.IsActive).ToList();
        }
        catch (JsonException)
        {
            return new List<BaseGramsPriceDto>();
        }
    }

    /// <summary>
    /// The customer's pricing from their latest priced (non-fixed) sale line; when there is none, their active price table;
    /// else null. Prefills a new sale; every value stays editable (DEC-80, DEC-82).
    /// </summary>
    public virtual async Task<CustomerPriceTermsDto> GetCustomerPriceTerms(Guid customerId)
    {
        // DEC-267: the price chosen on the customer's page, offered first while it is still among the farm's prices.
        var chosen = await _customers.GetAll().AsNoTracking().Where(c => c.Id == customerId).Select(c => c.DefaultPriceTermsId).FirstOrDefaultAsync();
        if (chosen.HasValue && !(await GetBaseGramsPrices()).Any(p => p.Id == chosen.Value))
        {
            chosen = null;
        }

        var last = await (from l in _lines.GetAll().AsNoTracking()
                          join s in _sales.GetAll().AsNoTracking() on l.SaleId equals s.Id
                          where s.CustomerId == customerId && l.PriceMethod != PriceMethod.Fixed
                          orderby s.SaleDate descending, s.CreationTime descending
                          select new { Line = l, s.SaleDate, s.DispatchReceiptNo }).FirstOrDefaultAsync();
        if (last != null)
        {
            var l = last.Line;
            var t = new CustomerPriceTermsDto { PriceMethod = l.PriceMethod, DefaultPriceTermsId = chosen };
            switch (l.PriceMethod)
            {
                case PriceMethod.BaseGrams:
                    (t.BasePricePerKg, t.BaseGrams, t.StepPerG) = (l.BasePricePerKg, l.BaseGrams, l.StepPerG);
                    break;
            }

            return t;
        }

        return chosen.HasValue ? new CustomerPriceTermsDto { DefaultPriceTermsId = chosen } : null;
    }

    public virtual async Task<SaleDto> Create(SaveSaleInput input)
    {
        // A retried save returns the sale already saved, with its receipt number, instead of a second sale (DEC-133, DEC-134).
        await OneRequestAtATimeAsync("sale", input.ClientRequestId);
        if (input.ClientRequestId.HasValue)
        {
            var existing = await _sales.GetAll().Where(x => x.ClientRequestId == input.ClientRequestId).Select(x => (Guid?)x.Id).FirstOrDefaultAsync();
            if (existing.HasValue)
            {
                return await Get(existing.Value);
            }
        }

        var sale = new Sale { Id = Guid.NewGuid(), ClientRequestId = input.ClientRequestId };
        var warnings = await ApplyAsync(sale, input, isNew: true);
        sale.DispatchReceiptNo = $"DR-{input.SaleDate:yyyy}-{await _sequences.NextAsync(NumberSequenceType.DispatchReceipt, input.SaleDate.ToString("yyyy")):0000}";
        await _sales.InsertAsync(sale);
        if (input.InitialPayment is { Amount: > 0 } p)
        {
            ValidatePayment(sale, p, await Farm.GetTodayAsync());
            await _payments.InsertAsync(new SalePayment { SaleId = sale.Id, PaidOn = p.PaidOn, Amount = p.Amount, Method = Clean(p.Method), Note = Clean(p.Note) });
            AddOverpaymentWarning(warnings, p.Amount, sale.Total);
        }

        await CurrentUnitOfWork.SaveChangesAsync();
        return await WithWarningsAsync(sale.Id, warnings, syncFlags: true);
    }

    public virtual async Task<SaleDto> Update(SaveSaleInput input)
    {
        if (!input.Id.HasValue)
        {
            throw new UserFriendlyException("Sale id is required.");
        }

        var sale = await _sales.GetAll().Include(s => s.Lines).Include(s => s.Payments).Include(s => s.Boxes).FirstOrDefaultAsync(s => s.Id == input.Id.Value)
                   ?? throw new UserFriendlyException("Sale not found.");
        Production.Concurrency.Check(sale.RowVersion, input.RowVersion);

        // DEC-243: payments are the customer's money for this sale. Once one is recorded the customer stays, and a
        // correction cannot bring the total below what was paid.
        var paid = sale.Payments.Sum(p => p.Amount);
        if (sale.Payments.Count > 0 && input.CustomerId != sale.CustomerId)
        {
            throw new UserFriendlyException("This sale has payments from its customer, so the customer cannot change. Void the sale and record it again for the right customer.");
        }

        var warnings = await ApplyAsync(sale, input, isNew: false);
        if (paid > 0 && sale.Total < paid - 0.005m)
        {
            throw new UserFriendlyException($"₱{paid:N2} is already paid on this sale; the corrected total of ₱{sale.Total:N2} is less. Check the kg and price.");
        }

        await CurrentUnitOfWork.SaveChangesAsync();
        return await WithWarningsAsync(sale.Id, warnings, syncFlags: true);
    }

    /// <summary>
    /// DEC-235: records the kg the customer received in each container, from the sale's page. The harvest tally keeps the
    /// farm's kg. The sale's kg follows its containers (DEC-234): a harvest sold on one line takes the sum of its containers'
    /// kg, so the amount follows, and any difference stays on the harvest as unsold. Saved through the same checks as Update.
    /// </summary>
    public virtual async Task<SaleDto> SetContainerKg(SetSaleCrateKgInput input)
    {
        var sale = await _sales.GetAll().Include(s => s.Lines).Include(s => s.Payments).Include(s => s.Boxes).FirstOrDefaultAsync(s => s.Id == input.SaleId)
                   ?? throw new UserFriendlyException("Sale not found.");
        Production.Concurrency.Check(sale.RowVersion, input.RowVersion);
        var mine = await _crates.GetAll().AsNoTracking().Where(c => c.SaleId == sale.Id).OrderBy(c => c.CrateNo).ToListAsync();
        if (mine.Count == 0)
        {
            throw new UserFriendlyException("This sale has no containers. Edit the sale to choose them.");
        }

        var given = new Dictionary<(Guid, int), SaleCrateInput>();
        foreach (var c in input.Crates ?? new List<SaleCrateInput>())
        {
            if (!mine.Any(m => m.HarvestId == c.HarvestId && m.CrateNo == c.CrateNo))
            {
                throw new UserFriendlyException($"Container {c.CrateNo} is not on this sale. Reload the page and try again.");
            }

            given[(c.HarvestId, c.CrateNo)] = c;
        }

        var crates = mine.Select(c => new SaleCrateInput
        {
            HarvestId = c.HarvestId, CrateNo = c.CrateNo,
            Kg = given.TryGetValue((c.HarvestId, c.CrateNo), out var g) ? g.Kg ?? c.Kg : c.SoldKg,
        }).ToList();
        var lines = sale.Lines.Select(l => new SaleLineInput
        {
            HarvestId = l.HarvestId, Kg = l.Kg, CustomerAcceptedKg = l.CustomerAcceptedKg, PricePerKg = l.PricePerKg, PriceMethod = l.PriceMethod,
            BasePricePerKg = l.BasePricePerKg, BaseGrams = l.BaseGrams, StepPerG = l.StepPerG, PriceAbwG = l.PriceAbwG,
        }).ToList();
        foreach (var group in crates.GroupBy(c => c.HarvestId))
        {
            var own = lines.Where(l => l.HarvestId == group.Key).ToList();
            if (own.Count == 1)
            {
                own[0].Kg = Math.Round(group.Sum(c => c.Kg ?? 0m), 3);
            }
        }

        var save = new SaveSaleInput
        {
            Id = sale.Id, RowVersion = input.RowVersion, CustomerId = sale.CustomerId, SaleDate = sale.SaleDate,
            PaymentTerms = sale.PaymentTerms, DueDate = sale.DueDate, Lines = lines, Crates = crates,
        };
        var warnings = await ApplyAsync(sale, save, isNew: false);
        await CurrentUnitOfWork.SaveChangesAsync();
        return await WithWarningsAsync(sale.Id, warnings, syncFlags: true);
    }

    /// <summary>Records a payment; allowed after the batch and cycle are closed. Paying more than the total warns.</summary>
    public virtual async Task<SaleDto> AddPayment(AddPaymentInput input)
    {
        Guid? requestId = input.ClientRequestId is { } id && id != Guid.Empty ? id : null;
        await OneRequestAtATimeAsync("sale-payment", requestId);
        if (requestId.HasValue)
        {
            var existingSaleId = await _payments.GetAll().AsNoTracking()
                .Where(p => p.ClientRequestId == requestId)
                .Select(p => (Guid?)p.SaleId)
                .FirstOrDefaultAsync();
            if (existingSaleId.HasValue)
            {
                if (existingSaleId.Value != input.SaleId)
                {
                    throw new UserFriendlyException("This payment request was already saved for a different sale.");
                }

                return await Get(existingSaleId.Value);
            }
        }

        var sale = await _sales.GetAll().Include(s => s.Lines).Include(s => s.Payments).FirstOrDefaultAsync(s => s.Id == input.SaleId)
                   ?? throw new UserFriendlyException("Sale not found.");
        var paidBeforePayment = sale.Payments.Sum(p => p.Amount);
        ValidatePayment(sale, input, await Farm.GetTodayAsync());
        await _payments.InsertAsync(new SalePayment { SaleId = sale.Id, PaidOn = input.PaidOn, Amount = input.Amount, Method = Clean(input.Method), Note = Clean(input.Note), ClientRequestId = requestId });
        await CurrentUnitOfWork.SaveChangesAsync();
        var warnings = new List<WarningDto>();
        AddOverpaymentWarning(warnings, paidBeforePayment + input.Amount, sale.Total);
        return await WithWarningsAsync(sale.Id, warnings);
    }

    /// <summary>Removes a payment entered by mistake (the change stays in the activity log).</summary>
    [AbpAuthorize(PermissionNames.Production_Manage)]
    public virtual async Task<SaleDto> RemovePayment(Abp.Application.Services.Dto.EntityDto<Guid> input)
    {
        var payment = await _payments.GetAsync(input.Id);
        await _payments.DeleteAsync(payment);
        await CurrentUnitOfWork.SaveChangesAsync();
        return await Get(payment.SaleId);
    }

    /// <summary>Voids a sale with a reason: its kg become unsold again; the dispatch receipt number is never reused.</summary>
    [AbpAuthorize(PermissionNames.Production_Manage)]
    public virtual async Task Void(VoidSaleInput input)
    {
        var sale = await _sales.GetAll().Include(s => s.Lines).FirstOrDefaultAsync(s => s.Id == input.Id)
                   ?? throw new UserFriendlyException("Sale not found.");
        var harvestIds = sale.Lines.Select(l => l.HarvestId).Distinct().ToList();
        await LockAccountingBatchesAsync(harvestIds);

        sale.VoidReason = input.Reason.Trim();
        // Its crates are free for another sale again (DEC-86).
        foreach (var crate in await _crates.GetAll().Where(c => c.SaleId == sale.Id).ToListAsync())
        {
            crate.SaleId = null;
            crate.SaleKg = null;
        }

        await CurrentUnitOfWork.SaveChangesAsync();
        await _sales.DeleteAsync(sale);
        if (EntryFlags != null)
        {
            await EntryFlags.CloseAsync(EntryFlagRecord.Sale, sale.Id, input.Reason.Trim());
        }
    }

    /// <summary>
    /// Serializes every sale change that affects harvested kilograms with batch closure. The lock order is harvest first,
    /// then batch, matching harvest corrections and not-sold entries. A close either sees the completed accounting change
    /// or wins the batch lock and makes the sale change refuse.
    /// </summary>
    private async Task LockAccountingBatchesAsync(IEnumerable<Guid> harvestIds)
    {
        var ids = harvestIds.Distinct().OrderBy(id => id).ToList();
        if (ids.Count == 0)
        {
            return;
        }

        if (RowLocker != null)
        {
            foreach (var id in ids)
            {
                await RowLocker.LockAsync(RowLockTarget.Harvest, id);
            }
        }

        var harvestBatches = await _harvests.GetAll().Where(h => ids.Contains(h.Id))
            .Select(h => new { h.Id, h.BatchId }).ToListAsync();
        if (harvestBatches.Count != ids.Count)
        {
            throw new UserFriendlyException("One of the harvests on this sale no longer exists. Reload the sale and try again.");
        }

        var batchIds = harvestBatches.Select(h => h.BatchId).Distinct().OrderBy(id => id).ToList();
        if (RowLocker != null)
        {
            foreach (var id in batchIds)
            {
                await RowLocker.LockAsync(RowLockTarget.Batch, id);
            }
        }

        var batches = await _batches.GetAll().Where(b => batchIds.Contains(b.Id)).ToListAsync();
        if (batches.Count != batchIds.Count)
        {
            throw new UserFriendlyException("One of the batches for this sale no longer exists. Contact an administrator.");
        }

        if (batches.Any(b => b.Status == BatchStatus.Closed))
        {
            throw new UserFriendlyException("This batch is closed; its sales and accounting records are read-only. Reopen it before making changes.");
        }
    }

    private IQueryable<Sale> Query() => _sales.GetAll().AsNoTracking()
        .Include(s => s.Customer).Include(s => s.Payments)
        .Include(s => s.Lines).Include(s => s.Boxes);

    private static string Clean(string value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    /// <summary>DEC-187: the longest credit term a due date can give; longer is almost always a mistyped year.</summary>
    public const int MaxCreditDays = 180;

    private static void ValidatePayment(Sale sale, PaymentInput p, DateOnly today)
    {
        // DEC-187: money is recorded when it comes in, so a payment cannot be dated ahead.
        if (p.PaidOn > today)
        {
            throw new UserFriendlyException("A payment cannot be dated in the future. Record it on the day it is paid.");
        }

        if (p.Amount <= 0)
        {
            throw new UserFriendlyException("A payment must be greater than zero.");
        }

        if (p.PaidOn < sale.SaleDate)
        {
            throw new UserFriendlyException("A payment cannot be dated before the sale date.");
        }
    }

    private static void AddOverpaymentWarning(List<WarningDto> warnings, decimal paid, decimal total)
    {
        if (paid > total)
        {
            warnings.Add(new WarningDto { Kind = "Overpayment", Message = $"Payments (₱{paid:N2}) are more than the sale total (₱{total:N2}); the difference shows as overpaid." });
        }
    }

    private async Task<List<WarningDto>> ApplyAsync(Sale sale, SaveSaleInput input, bool isNew)
    {
        var warnings = new List<WarningDto>();
        var customer = await _customers.FirstOrDefaultAsync(b => b.Id == input.CustomerId) ?? throw new UserFriendlyException("Choose a customer.");
        if (!customer.IsActive && customer.Id != sale.CustomerId)
        {
            throw new UserFriendlyException("This customer was removed. Choose another, or restore them under Customers.");
        }

        // DEC-187: a sale is recorded after the shrimp leave the farm; a due date is weeks away, not years.
        if (input.SaleDate > await Farm.GetTodayAsync())
        {
            throw new UserFriendlyException("The sale date cannot be in the future.");
        }

        if (input.DueDate.HasValue && input.DueDate.Value < input.SaleDate)
        {
            throw new UserFriendlyException("The due date cannot be before the sale date.");
        }

        if (input.DueDate.HasValue && input.DueDate.Value > input.SaleDate.AddDays(MaxCreditDays))
        {
            throw new UserFriendlyException($"The due date is more than {MaxCreditDays} days after the sale. Check the year.");
        }

        var lines = input.Lines ?? new List<SaleLineInput>();
        if (lines.Count == 0)
        {
            throw new UserFriendlyException("Add at least one sale line.");
        }

        if (lines.GroupBy(l => l.HarvestId).Any(g => g.Count() > 1))
        {
            throw new UserFriendlyException("Each harvest can appear only once on a sale.");
        }

        if (!isNew && sale.Payments.Any(p => p.PaidOn < input.SaleDate))
        {
            throw new UserFriendlyException("A payment is dated before this sale date.");
        }

        var zone = await Farm.GetTimeZoneAsync();
        var harvestIds = lines.Select(l => l.HarvestId).Distinct().ToList();
        if (await _harvests.GetAll().CountAsync(h => harvestIds.Contains(h.Id)) != harvestIds.Count)
        {
            throw new UserFriendlyException("Choose a harvest of this farm for every line.");
        }

        // A correction also releases the old harvests it no longer sells from. Lock both sides, then their batches,
        // in a stable order so closure cannot race a sale being added, changed or removed.
        var previousHarvestIds = sale.Lines.Select(l => l.HarvestId).Distinct().ToList();
        // DEC-158: a sale belongs to one harvest. A sale saved before the rule that names several keeps them on a correction,
        // but cannot take in another harvest.
        if (harvestIds.Count > 1 && (isNew || harvestIds.Except(previousHarvestIds).Any() || previousHarvestIds.Count <= 1))
        {
            throw new UserFriendlyException("A sale sells from one harvest. Record a separate sale from each harvest.");
        }

        var allHarvestIds = harvestIds.Concat(previousHarvestIds).Distinct().ToList();
        await LockAccountingBatchesAsync(allHarvestIds);

        // Read the harvests' kg only after the locks are held, so a concurrent harvest correction is not validated stale.
        var harvests = await _harvests.GetAll().Include(h => h.Disposals)
            .Where(h => allHarvestIds.Contains(h.Id)).ToDictionaryAsync(h => h.Id);
        var targetHarvests = harvests.Where(x => harvestIds.Contains(x.Key)).ToDictionary(x => x.Key, x => x.Value);
        var exceptSale = isNew ? (Guid?)null : sale.Id;
        var soldElsewhere = await SoldByHarvestAsync(targetHarvests.Keys.ToList(), exceptSale);
        var diffPct = await _standards.GetAsync(FarmThresholds.CustomerWeightDiffPct);
        var references = new Dictionary<SaleLineInput, LineReference>();

        foreach (var l in lines)
        {
            var harvest = harvests[l.HarvestId];
            if (input.SaleDate < FarmClock.LocalDate(harvest.HarvestedAtUtc, zone))
            {
                throw new UserFriendlyException($"The sale date cannot be before the harvest date ({FarmClock.LocalDate(harvest.HarvestedAtUtc, zone):MMM d, yyyy}).");
            }

            var unsold = harvest.TotalKg - harvest.Disposals.Sum(d => d.Kg) - (soldElsewhere.TryGetValue(harvest.Id, out var s) ? s : 0m);
            if (l.Kg > unsold)
            {
                throw new UserFriendlyException($"{l.Kg:0.###} kg is more than the {unsold:0.###} kg left to sell from this harvest.");
            }

            // Priced lines (DEC-80, DEC-82): the method's terms are required; the agreed price may differ (warns).
            if (!Enum.IsDefined(l.PriceMethod))
            {
                throw new UserFriendlyException("Choose how the price was agreed.");
            }

            var reference = await ReferencePriceAsync(l, harvest);
            references[l] = reference;
            if (reference.Price.HasValue && reference.Price.Value < 0)
            {
                warnings.Add(new WarningDto { Kind = "PriceFormula", Message = $"The {reference.Name} gives a negative price (₱{reference.Price:N2}). Check its terms." });
            }
            else if (reference.Price.HasValue && Math.Abs(l.PricePerKg - reference.Price.Value) >= 0.01m)
            {
                warnings.Add(new WarningDto
                {
                    Kind = "PriceFormula",
                    Message = $"The price ₱{l.PricePerKg:N2}/kg differs from the {reference.Name} price ₱{reference.Price:N2}/kg ({reference.Working}). Saved as entered.",
                });
            }

            if (l.PricePerKg == 0)
            {
                warnings.Add(new WarningDto { Kind = "Price", Message = "The price is ₱0 per kg." });
            }

            if (l.CustomerAcceptedKg.HasValue && l.Kg > 0 && Math.Abs(l.CustomerAcceptedKg.Value - l.Kg) / l.Kg * 100m > diffPct)
            {
                warnings.Add(new WarningDto
                {
                    Kind = "CustomerWeight",
                    Message = $"The customer accepted {l.CustomerAcceptedKg:0.###} kg of {l.Kg:0.###} kg, more than {diffPct:0.#}% different. Check both weights.",
                });
            }
        }

        // Σ sold + Σ not sold ≤ the harvest's total (DEC-67).
        foreach (var h in targetHarvests.Values)
        {
            var soldHere = lines.Where(l => l.HarvestId == h.Id).Sum(l => l.Kg);
            var soldOther = soldElsewhere.TryGetValue(h.Id, out var kg) ? kg : 0m;
            var notSold = h.Disposals.Sum(d => d.Kg);
            if (soldHere + soldOther + notSold > h.TotalKg)
            {
                throw new UserFriendlyException($"The harvest of {FarmClock.LocalDate(h.HarvestedAtUtc, zone):MMM d, yyyy} would have {soldHere + soldOther:0.###} kg sold and {notSold:0.###} kg not sold, more than its {h.TotalKg:0.###} kg.");
            }
        }

        // DEC-79: shrimp sold from a batch whose fry delivery has no SFSC number can be confiscated (FAO 225-1). Warn, never block.
        var noSfsc = await _harvests.GetAll().AsNoTracking().Where(h => harvestIds.Contains(h.Id))
            .Where(h => h.Batch.Cycle.FryDelivery.SfscNo == null || h.Batch.Cycle.FryDelivery.SfscNo == "")
            .Select(h => h.Batch.BatchCode).Distinct().ToListAsync();
        if (noSfsc.Count > 0)
        {
            warnings.Add(new WarningDto
            {
                Kind = "Sfsc",
                Message = $"Batch {string.Join(", ", noSfsc.OrderBy(c => c))}: the fry delivery has no Shrimp Fry Source Certificate number. Without it the shrimp can be confiscated (BFAR FAO 225-1); add it on the fry delivery before dispatch.",
            });
        }

        sale.CustomerId = customer.Id;
        sale.SaleDate = input.SaleDate;
        sale.PaymentTerms = Clean(input.PaymentTerms);
        sale.DueDate = input.DueDate;

        foreach (var existing in sale.Lines.ToList())
        {
            sale.Lines.Remove(existing);
            await _lines.DeleteAsync(existing);
        }

        foreach (var l in lines)
        {
            var m = l.PriceMethod;
            sale.Lines.Add(new SaleLine
            {
                SaleId = sale.Id, HarvestId = l.HarvestId, Kg = l.Kg, CustomerAcceptedKg = l.CustomerAcceptedKg, PricePerKg = l.PricePerKg,
                PriceMethod = m,
                BasePricePerKg = m == PriceMethod.BaseGrams ? l.BasePricePerKg : null,
                BaseGrams = m == PriceMethod.BaseGrams ? l.BaseGrams : null, StepPerG = m == PriceMethod.BaseGrams ? l.StepPerG : null, PriceAbwG = m == PriceMethod.BaseGrams ? l.PriceAbwG : null,
            });
        }

        // DEC-234: a sale is handed over one way, in the harvest's containers or in boxes, and that way gives its kg.
        // Only what this save sends is checked, so a sale saved with both before DEC-234 still opens and saves.
        if (input.Crates is { Count: > 0 } && input.Boxes is { Count: > 0 })
        {
            throw new UserFriendlyException("Hand the sale over in containers or in boxes, not both. Choose one and save again.");
        }

        await ApplyCratesAsync(sale, input, targetHarvests, lines, zone, warnings);
        await ApplyBoxesAsync(sale, input, customer.Id, lines.Sum(l => l.Kg), warnings);
        return warnings;
    }

    /// <summary>
    /// The boxes handed over (DEC-228): groups of boxes of one container, each with its count and kg. The container is the
    /// farm's or this customer's; one that was deactivated stays allowed on the sale that already uses it. Never blocking on
    /// weight: when the boxes do not hold the kg sold, the sale saves with a warning, because the price comes from the kg sold.
    /// </summary>
    /// <summary>The name a box with no type set up is recorded under.</summary>
    public const string PlainBoxName = "Box";

    private async Task ApplyBoxesAsync(Sale sale, SaveSaleInput input, Guid customerId, decimal soldKg, List<WarningDto> warnings)
    {
        if (input.Boxes == null)
        {
            // Left as they are; still checked, so a kept flag (DEC-188) is not closed by a save that did not send them.
            AddBoxWarning(sale.Boxes, soldKg, warnings);
            return;
        }

        if (input.Boxes.Count > SaleBox.MaxGroups)
        {
            throw new UserFriendlyException($"A sale can have up to {SaleBox.MaxGroups} groups of boxes.");
        }

        var ids = input.Boxes.Where(b => b.ContainerTypeId.HasValue).Select(b => b.ContainerTypeId.Value).Distinct().ToList();
        var containers = await _containers.GetAll().Where(c => ids.Contains(c.Id)).ToDictionaryAsync(c => c.Id);
        var already = sale.Boxes.Where(b => b.ContainerTypeId.HasValue).Select(b => b.ContainerTypeId.Value).ToHashSet();
        var rows = new List<SaleBox>();
        foreach (var b in input.Boxes)
        {
            // No box set up: the boxes are recorded as plain "Box", with the count and kg typed (no setup needed).
            if (!b.ContainerTypeId.HasValue)
            {
                if (b.Count < 1 || b.Count > SaleBox.MaxCount)
                {
                    throw new UserFriendlyException($"Enter how many boxes, from 1 to {SaleBox.MaxCount}.");
                }

                if (b.Kg <= 0 || b.Kg > 1_000_000m)
                {
                    throw new UserFriendlyException($"Enter the kg in the {b.Count} box(es).");
                }

                rows.Add(new SaleBox { SaleId = sale.Id, RowNo = rows.Count + 1, ContainerTypeId = null, ContainerName = PlainBoxName, Count = b.Count, Kg = Math.Round(b.Kg, 3) });
                continue;
            }

            if (!containers.TryGetValue(b.ContainerTypeId.Value, out var c))
            {
                throw new UserFriendlyException("Choose the box for each group of boxes.");
            }

            if (c.CustomerId.HasValue && c.CustomerId != customerId)
            {
                throw new UserFriendlyException($"{c.Name} belongs to another customer. Choose the farm's box or this customer's.");
            }

            if (!c.IsActive && !already.Contains(c.Id))
            {
                throw new UserFriendlyException($"{c.Name} is no longer in use. Choose another box.");
            }

            if (b.Count < 1 || b.Count > SaleBox.MaxCount)
            {
                throw new UserFriendlyException($"Enter how many boxes of {c.Name}, from 1 to {SaleBox.MaxCount}.");
            }

            if (b.Kg <= 0 || b.Kg > 1_000_000m)
            {
                throw new UserFriendlyException($"Enter the kg in the {b.Count} box(es) of {c.Name}.");
            }

            rows.Add(new SaleBox { SaleId = sale.Id, RowNo = rows.Count + 1, ContainerTypeId = c.Id, ContainerName = c.Name, Count = b.Count, Kg = Math.Round(b.Kg, 3) });
        }

        foreach (var existing in sale.Boxes.ToList())
        {
            sale.Boxes.Remove(existing);
            await _boxes.DeleteAsync(existing);
        }

        sale.Boxes.AddRange(rows);
        AddBoxWarning(rows, soldKg, warnings);
    }

    /// <summary>
    /// The containers the sale form offers for boxes (DEC-228): the active ones that are not crates, the farm's and every
    /// customer's (the form shows the farm's and the chosen customer's). Read with the sales permission, so a person who
    /// records sales but not harvests can still record the boxes.
    /// </summary>
    public virtual async Task<List<SaleBoxOptionDto>> GetBoxOptions()
    {
        return await _containers.GetAll().AsNoTracking()
            .Where(c => c.IsActive && c.Kind != ContainerType.DefaultKind)
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Name)
            .Select(c => new SaleBoxOptionDto { Id = c.Id, Name = c.Name, Kind = c.Kind, NominalKg = c.NominalKg, CustomerId = c.CustomerId })
            .ToListAsync();
    }

    private static void AddBoxWarning(List<SaleBox> rows, decimal soldKg, List<WarningDto> warnings)
    {
        var boxKg = rows.Sum(r => r.Kg);
        if (rows.Count > 0 && Math.Abs(boxKg - soldKg) >= 0.001m)
        {
            var diff = boxKg - soldKg;
            warnings.Add(new WarningDto
            {
                Kind = "BoxTally",
                Message = $"The {rows.Sum(r => r.Count)} box(es) hold {boxKg:0.###} kg, {Math.Abs(diff):0.###} kg {(diff < 0 ? "less" : "more")} than the {soldKg:0.###} kg sold. Check the box groups.",
            });
        }
    }

    /// <summary>
    /// Crates dispatched on the sale (DEC-86). A crate is on at most one sale and comes from a harvest the sale sells from;
    /// crates of a harvest the sale no longer sells from are freed. Optional and never blocking on weight: when the crates
    /// of a harvest do not add up to the kg sold from it, the sale saves with a warning.
    /// </summary>
    private async Task ApplyCratesAsync(Sale sale, SaveSaleInput input, Dictionary<Guid, Harvest> harvests, List<SaleLineInput> lines,
        TimeZoneInfo zone, List<WarningDto> warnings)
    {
        var mine = await _crates.GetAll().Where(c => c.SaleId == sale.Id).ToListAsync();
        foreach (var gone in mine.Where(c => !harvests.ContainsKey(c.HarvestId)).ToList())
        {
            gone.SaleId = null;
            gone.SaleKg = null;
            mine.Remove(gone);
        }

        if (input.Crates != null)
        {
            var wanted = input.Crates;
            if (wanted.GroupBy(c => new { c.HarvestId, c.CrateNo }).Any(g => g.Count() > 1))
            {
                throw new UserFriendlyException("Each container can be listed only once on a sale.");
            }

            if (wanted.Any(c => !harvests.ContainsKey(c.HarvestId)))
            {
                throw new UserFriendlyException("Containers can only come from a harvest this sale sells from.");
            }

            var wantedHarvestIds = wanted.Select(c => c.HarvestId).Distinct().ToList();
            var pool = await _crates.GetAll().Where(c => wantedHarvestIds.Contains(c.HarvestId)).ToListAsync();
            var chosen = new List<HarvestCrate>();
            foreach (var w in wanted)
            {
                var crate = pool.FirstOrDefault(c => c.HarvestId == w.HarvestId && c.CrateNo == w.CrateNo)
                            ?? throw new UserFriendlyException($"Container {w.CrateNo} is not on that harvest's tally.");
                if (crate.SaleId.HasValue && crate.SaleId != sale.Id)
                {
                    var receipt = await _sales.GetAll().Where(s => s.Id == crate.SaleId.Value).Select(s => s.DispatchReceiptNo).FirstOrDefaultAsync();
                    throw new UserFriendlyException($"Container {w.CrateNo} is already on dispatch receipt {receipt}.");
                }

                if (w.Kg is { } kg && (kg <= 0 || kg > 1_000m))
                {
                    throw new UserFriendlyException($"Enter the kg the customer received in container {w.CrateNo}, more than 0.");
                }

                // DEC-235: the customer's weight is kept only where it differs from the farm's tally. A save that sends no kg
                // (the sale form) keeps the weight already recorded for a container this sale already has.
                decimal? saleKg = null;
                if (w.Kg is { } k)
                {
                    saleKg = Math.Abs(k - crate.Kg) >= 0.001m ? Math.Round(k, 3) : null;
                }
                else if (crate.SaleId == sale.Id)
                {
                    saleKg = crate.SaleKg;
                }

                crate.SaleKg = saleKg;
                chosen.Add(crate);
            }

            foreach (var freed in mine.Where(c => !chosen.Contains(c)))
            {
                freed.SaleId = null;
                freed.SaleKg = null;
            }

            foreach (var crate in chosen)
            {
                crate.SaleId = sale.Id;
            }

            mine = chosen;
        }

        foreach (var group in mine.GroupBy(c => c.HarvestId))
        {
            var crateKg = group.Sum(c => c.SoldKg);
            var soldKg = lines.Where(l => l.HarvestId == group.Key).Sum(l => l.Kg);
            if (Math.Abs(crateKg - soldKg) >= 0.001m)
            {
                var day = FarmClock.LocalDate(harvests[group.Key].HarvestedAtUtc, zone);
                warnings.Add(new WarningDto
                {
                    Kind = "CrateTally",
                    Message = $"The {group.Count()} container(s) from the {day:d MMM yyyy} harvest weigh {crateKg:0.###} kg, but this sale takes {soldKg:0.###} kg from it.",
                });
            }
        }
    }

    private async Task<SaleDto> WithWarningsAsync(Guid id, List<WarningDto> warnings, bool syncFlags = false)
    {
        var dto = await Get(id);
        dto.Warnings.AddRange(warnings);
        // DEC-188: weights or prices that do not agree stay on the sale until answered (a payment does not re-check them).
        if (syncFlags && EntryFlags != null)
        {
            await EntryFlags.SyncAsync(EntryFlagRecord.Sale, id, null, dto.SaleDate, $"Sale {dto.DispatchReceiptNo}", warnings);
            await CurrentUnitOfWork.SaveChangesAsync();
        }

        return dto;
    }

    private async Task<Dictionary<Guid, decimal>> SoldByHarvestAsync(List<Guid> harvestIds, Guid? exceptSaleId)
    {
        return await (from l in _lines.GetAll()
                      join s in _sales.GetAll() on l.SaleId equals s.Id
                      where harvestIds.Contains(l.HarvestId) && s.Id != exceptSaleId
                      group l by l.HarvestId into g
                      select new { g.Key, Kg = g.Sum(x => x.Kg) }).ToDictionaryAsync(x => x.Key, x => x.Kg);
    }

    private async Task<List<SaleDto>> MapAsync(List<Sale> sales, bool detail)
    {
        var profile = await Farm.GetProfileAsync();
        var today = FarmClock.Today(await Farm.GetTimeZoneAsync());
        var names = await GetUserNamesAsync(sales.Select(s => s.CreatorUserId).Concat(sales.SelectMany(s => s.Payments).Select(p => p.CreatorUserId)));
        var harvestIds = sales.SelectMany(s => s.Lines).Select(l => l.HarvestId).Distinct().ToList();
        var harvests = await _harvests.GetAll().AsNoTracking().Include(h => h.Batch).ThenInclude(b => b.Pond).Include(h => h.Batch).ThenInclude(b => b.Cycle).ThenInclude(c => c.FryDelivery)
            .Where(h => harvestIds.Contains(h.Id)).ToDictionaryAsync(h => h.Id);
        // DEC-215: the registration and the "Show on printouts" records, found by the document type's role, not its name.
        var printed = detail ? await _printedDocuments.GetAsync(today) : null;

        // The crates dispatched on each sale (DEC-86), for the dispatch receipt's crate tally.
        var saleIds = sales.Select(s => s.Id).ToList();
        var crates = detail
            ? await _crates.GetAll().AsNoTracking().Where(c => c.SaleId != null && saleIds.Contains(c.SaleId.Value)).ToListAsync()
            : new List<HarvestCrate>();

        return sales.Select(s =>
        {
            var lines = s.Lines.Select(l =>
            {
                var h = harvests.TryGetValue(l.HarvestId, out var hv) ? hv : null;
                return new SaleLineDto
                {
                    Id = l.Id, HarvestId = l.HarvestId, HarvestAbwG = h?.AbwG, HarvestAbwSampleWeightG = h?.AbwSampleWeightG, HarvestAbwSamplePieces = h?.AbwSamplePieces, HarvestType = h?.HarvestType, HarvestedAtUtc = h?.HarvestedAtUtc ?? default, BatchId = h?.BatchId ?? Guid.Empty,
                    BatchCode = h?.Batch?.BatchCode, PondCode = h?.Batch?.Pond?.PondCode, CycleCode = h?.Batch?.Cycle?.CycleCode,
                    LotCode = h?.LotCode, Kg = l.Kg, CustomerAcceptedKg = l.CustomerAcceptedKg,
                    PricePerKg = l.PricePerKg, Amount = l.Amount,
                    PriceMethod = l.PriceMethod, BasePricePerKg = l.BasePricePerKg, BaseGrams = l.BaseGrams, StepPerG = l.StepPerG, PriceAbwG = l.PriceAbwG,
                };
            }).OrderBy(l => l.HarvestedAtUtc).ToList();
            var sfscNos = detail
                ? string.Join(", ", s.Lines
                    .Select(l => harvests.TryGetValue(l.HarvestId, out var hx) ? hx.Batch?.Cycle?.FryDelivery?.SfscNo : null)
                    .Where(n => !string.IsNullOrWhiteSpace(n)).Distinct())
                : null;
            return new SaleDto
            {
                RowVersion = Production.Concurrency.Encode(s.RowVersion),
                Id = s.Id, DispatchReceiptNo = s.DispatchReceiptNo, CustomerId = s.CustomerId, CustomerName = s.Customer?.Name, CustomerContact = s.Customer?.ContactPerson,
                CustomerPhone = s.Customer?.Phone, CustomerAddress = s.Customer?.Address, SaleDate = s.SaleDate, PaymentTerms = s.PaymentTerms, DueDate = s.DueDate,
                PaymentStatus = s.Status, IsOverdue = s.IsOverdue(today), Total = s.Total, Paid = s.Paid, Balance = Math.Max(0, s.Total - s.Paid), Overpaid = Math.Max(0, s.Paid - s.Total),
                TotalKg = lines.Sum(l => l.Kg), TotalCustomerKg = lines.Any(l => l.CustomerAcceptedKg.HasValue) ? lines.Sum(l => l.CustomerAcceptedKg ?? l.Kg) : null,
                Lines = lines,
                Payments = s.Payments.OrderBy(p => p.PaidOn).ThenBy(p => p.CreationTime)
                    .Select(p => new SalePaymentDto { Id = p.Id, PaidOn = p.PaidOn, Amount = p.Amount, Method = p.Method, Note = p.Note, RecordedBy = NameOf(names, p.CreatorUserId) }).ToList(),
                Batches = string.Join(", ", lines.Select(l => $"{l.PondCode} · {l.BatchCode}").Distinct()),
                RecordedBy = NameOf(names, s.CreatorUserId), CreationTime = s.CreationTime,
                FarmName = profile.FarmName, FarmAddress = profile.FormatAddress(),
                FarmContact = string.Join(" · ", new[] { profile.ContactName, profile.ContactPhone, profile.ContactEmail }.Where(x => !string.IsNullOrWhiteSpace(x))),
                BfarRegistrationNo = printed?.RegistrationNo,
                PrintedDocuments = printed?.Others ?? new List<PrintedDocumentDto>(),
                SfscNos = string.IsNullOrEmpty(sfscNos) ? null : sfscNos,
                Crates = crates.Where(c => c.SaleId == s.Id)
                    .Select(c => new SaleCrateDto
                    {
                        HarvestId = c.HarvestId, LotCode = harvests.TryGetValue(c.HarvestId, out var ch) ? ch.LotCode : null, CrateNo = c.CrateNo,
                        // DEC-235: the receipt lists the kg the customer received; the farm's tally kg is kept beside it.
                        Kg = c.SoldKg, HarvestKg = c.Kg,
                        ContainerName = c.ContainerName, TareKg = c.TareKg, GrossKg = c.SaleKg.HasValue ? null : c.GrossKg,
                    })
                    .OrderBy(c => c.LotCode).ThenBy(c => c.HarvestId).ThenBy(c => c.CrateNo).ToList(),
                Boxes = s.Boxes.OrderBy(b => b.RowNo)
                    .Select(b => new SaleBoxDto { RowNo = b.RowNo, ContainerTypeId = b.ContainerTypeId, ContainerName = b.ContainerName, Count = b.Count, Kg = b.Kg }).ToList(),
            };
        }).ToList();
    }

    /// <summary>The price a line's method gives, with copies to keep on the line (DEC-80, DEC-82). Fixed gives none.</summary>
    private sealed record LineReference(decimal? Price, string Name, string Working);

    /// <summary>
    /// Checks a priced line's terms and works out its reference price. Fills in the line's ABW or count when empty (from the
    /// harvest's ABW), so the saved line shows what the price was based on.
    /// </summary>
    private async Task<LineReference> ReferencePriceAsync(SaleLineInput l, Harvest harvest)
    {
        switch (l.PriceMethod)
        {
            case PriceMethod.BaseGrams:
            {
                if (!l.BasePricePerKg.HasValue || !l.BaseGrams.HasValue || !l.StepPerG.HasValue)
                {
                    throw new UserFriendlyException($"Enter the base grams, the price at the base and the amount per gram above.");
                }

                var abw = l.PriceAbwG ?? harvest.AbwG ?? throw new UserFriendlyException($"Enter the ABW the price is based on; the harvest has no sampled ABW.");
                l.PriceAbwG = Math.Round(abw, 2, MidpointRounding.AwayFromZero);
                if (l.PriceAbwG.Value < l.BaseGrams.Value)
                {
                    throw new UserFriendlyException($"The ABW ({l.PriceAbwG:0.##} g) is below Base-{l.BaseGrams:0.##}. Check the harvest ABW or the base grams.");
                }

                var price = SaleLine.BaseGramsPrice(l.BasePricePerKg.Value, l.BaseGrams.Value, l.StepPerG.Value, l.PriceAbwG.Value);
                return new LineReference(price, "base-grams", $"Base-{l.BaseGrams:0.##}: ₱{l.BasePricePerKg:N2} + ₱{l.StepPerG:N2}/g, ABW {l.PriceAbwG:0.##} g");
            }

            default:
                return new LineReference(null, null, null);
        }
    }
}
