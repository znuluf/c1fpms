using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Runtime.Session;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Production.Dto;
using Capstone.Domain;
using Capstone.Production;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Harvests;

public class DisposalInput
{
    [Range(0.001, 100000000, ErrorMessage = "Not-sold kg must be greater than zero.")]
    public decimal Kg { get; set; }

    public DisposalReason Reason { get; set; }

    [StringLength(HarvestDisposal.MaxNoteLength)]
    public string Note { get; set; }
}

public class RecordDisposalInput : DisposalInput
{
    public Guid HarvestId { get; set; }
}

/// <summary>Voids a harvest (DEC-243): the Owner gives a reason; the page's version guards against a stale page.</summary>
public class VoidHarvestInput
{
    public Guid Id { get; set; }

    [Required, StringLength(Harvest.MaxVoidReasonLength)]
    public string Reason { get; set; }

    public string RowVersion { get; set; }
}

/// <summary>One weighed container on the tally sheet (DEC-80); container numbers follow the list order.</summary>
public class CrateInput
{
    /// <summary>Net shrimp weight in kg.</summary>
    [Range(0.001, 10000, ErrorMessage = "A container's kg must be greater than zero.")]
    public decimal Kg { get; set; }

    /// <summary>DEC-278: the container's kind when the tally mixes kinds; empty takes the harvest's container.</summary>
    public string ContainerName { get; set; }
}

public class CrateDto
{
    public int CrateNo { get; set; }

    /// <summary>Net shrimp kg.</summary>
    public decimal Kg { get; set; }

    /// <summary>DEC-278: the container's kind; null when the harvest names none.</summary>
    public string ContainerName { get; set; }

    /// <summary>The sale this crate was dispatched on (DEC-86); null while it is on no sale.</summary>
    public Guid? SaleId { get; set; }

    /// <summary>DEC-235: the kg the customer received in it on its sale, when not the same as Kg.</summary>
    public decimal? SaleKg { get; set; }

    /// <summary>The dispatch receipt and customer of its sale, for the tally's Sale column.</summary>
    public string DispatchReceiptNo { get; set; }

    public string CustomerName { get; set; }
}

public class SaveHarvestInput
{
    public Guid? Id { get; set; }

    /// <summary>New harvests: one id per form; a retry with the same id returns the saved harvest (DEC-133).</summary>
    public Guid? ClientRequestId { get; set; }

    /// <summary>Corrections: the version the page loaded; a stale one is refused (DEC-133).</summary>
    public string RowVersion { get; set; }
    public Guid BatchId { get; set; }
    public DateTime HarvestedAt { get; set; }
    public HarvestType HarvestType { get; set; }

    /// <summary>Emergency harvests only (DEC-140): are there still shrimp in the pond afterwards?</summary>
    public bool? ShrimpLeft { get; set; }

    /// <summary>Required for a Final harvest: staff explicitly confirm no shrimp remain in the pond.</summary>
    public bool PondEmptiedConfirmed { get; set; }

    /// <summary>Emergency harvests only (DEC-140): why the harvest was made.</summary>
    public EmergencyReason? EmergencyReason { get; set; }

    [StringLength(Harvest.MaxEmergencyNoteLength)]
    public string EmergencyNote { get; set; }

    /// <summary>Optional day to follow up shrimp still unsold (DEC-140); empty uses the farm's follow-up period.</summary>
    public DateOnly? FollowUpOn { get; set; }

    [Range(0.001, 100000000, ErrorMessage = "Total kg must be greater than zero.")]
    public decimal TotalKg { get; set; }

    [Range(0, 100000)]
    public int? Boxes { get; set; }

    [Range(0.01, 60, ErrorMessage = "Sampled ABW must be between 0.01 and 60 g.")]
    public decimal? AbwG { get; set; }

    /// <summary>Partial harvest only; defaults to using its ABW for remaining-biomass estimates.</summary>
    public bool UseHarvestAbwForBiomass { get; set; } = true;

    /// <summary>Required ABW sample weight (g); with the piece count it sets the ABW (DEC-144).</summary>
    [Range(0.01, 1000000, ErrorMessage = "The sample weight must be greater than zero.")]
    public decimal? AbwSampleWeightG { get; set; }

    [Range(1, 100000, ErrorMessage = "The sample piece count must be at least 1.")]
    public int? AbwSamplePieces { get; set; }

    [Range(0, 100000000)]
    public long? FinalCount { get; set; }

    public List<DisposalInput> Disposals { get; set; } = new();

    /// <summary>Optional crate tally (DEC-80). When given, TotalKg becomes the crate sum and Boxes the crate count.</summary>
    public List<CrateInput> Crates { get; set; } = new();

    /// <summary>DEC-278: the kind of container the harvest was weighed in, e.g. Tub. Optional; a new name joins the farm's list.</summary>
    [StringLength(HarvestCrate.MaxContainerNameLength)]
    public string ContainerName { get; set; }
}

/// <summary>DEC-278: the farm's whole list of harvest containers.</summary>
public class SaveHarvestContainersInput
{
    public List<string> Names { get; set; } = new();
}

public class DisposalDto
{
    public Guid Id { get; set; }
    public decimal Kg { get; set; }
    public DisposalReason Reason { get; set; }
    public string Note { get; set; }
    public DateTime CreationTime { get; set; }
    public string RecordedBy { get; set; }
}

/// <summary>Where a harvest stands against its sales (DEC-85 step 5). Kilos recorded as not sold count as accounted for.</summary>
public enum HarvestSaleStatus
{
    /// <summary>Nothing sold yet.</summary>
    Unsold = 1,

    /// <summary>Some sold, and some kilos neither sold nor recorded as not sold.</summary>
    PartlySold = 2,

    /// <summary>Some sold, and every kilo is sold or recorded as not sold.</summary>
    Sold = 3,
}

public class GetHarvestsInput : PagedInput
{
    public Guid? BatchId { get; set; }
    public HarvestType? HarvestType { get; set; }

    /// <summary>A customer any of the harvest was sold to.</summary>
    public Guid? CustomerId { get; set; }

    /// <summary>Harvest date range, in farm time (both ends included).</summary>
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }

    public HarvestSaleStatus? SaleStatus { get; set; }

    /// <summary>Only harvests with kilos neither sold nor recorded as not sold.</summary>
    public bool UnaccountedOnly { get; set; }
}

public class HarvestDto
{
    public string RowVersion { get; set; }

    public Guid Id { get; set; }
    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public string PondCode { get; set; }
    public string CycleCode { get; set; }
    public BatchStatus BatchStatus { get; set; }
    public DateTime HarvestedAtUtc { get; set; }
    public HarvestType HarvestType { get; set; }

    /// <summary>Lot code (DEC-83); null until the farm's address allows one.</summary>
    public string LotCode { get; set; }

    public bool? ShrimpLeft { get; set; }
    public EmergencyReason? EmergencyReason { get; set; }
    public string EmergencyNote { get; set; }
    public decimal TotalKg { get; set; }
    public int? Boxes { get; set; }
    public decimal? AbwG { get; set; }
    public bool UseHarvestAbwForBiomass { get; set; }
    public decimal? AbwSampleWeightG { get; set; }
    public int? AbwSamplePieces { get; set; }
    public long? FinalCount { get; set; }
    public List<DisposalDto> Disposals { get; set; } = new();

    /// <summary>The crate tally in weighing order; empty when only the total was recorded (DEC-80).</summary>
    public List<CrateDto> Crates { get; set; } = new();

    /// <summary>DEC-278: the kind of container the harvest was weighed in; null when not given.</summary>
    public string ContainerName { get; set; }

    public decimal HarvestedPieces { get; set; }
    public decimal SoldKg { get; set; }
    public decimal NotSoldKg { get; set; }

    /// <summary>Kg neither sold nor recorded as not sold (DEC-67).</summary>
    public decimal UnaccountedKg { get; set; }

    /// <summary>Unsold, Partly sold or Sold (DEC-85 step 5).</summary>
    public HarvestSaleStatus SaleStatus { get; set; }

    /// <summary>
    /// While kilos are still unsold: the day to follow up (the farmer's choice, else the harvest date plus the farm's follow-up
    /// days); null once every kilo is sold or recorded as not sold (DEC-140).
    /// </summary>
    public DateOnly? FollowUpOn { get; set; }

    /// <summary>True when unsold kilos remain and the follow-up day is today or past.</summary>
    public bool FollowUpDue { get; set; }

    /// <summary>The day the farmer chose, when they chose one; null when the farm's follow-up days are used.</summary>
    public DateOnly? FollowUpChosenOn { get; set; }

    public string RecordedBy { get; set; }
    public DateTime CreationTime { get; set; }
    public bool CanEdit { get; set; }

    /// <summary>The Owner may void it (DEC-243): the batch is not Closed. Sales from it must be voided first.</summary>
    public bool CanVoid { get; set; }

    /// <summary>Set on save: e.g. a harvest before a treatment's safe harvest date (DEC-57).</summary>
    public List<WarningDto> Warnings { get; set; } = new();
}

/// <summary>A harvest whose unsold kilos are due for a follow-up (DEC-140).</summary>
public class HarvestFollowUpDto
{
    public Guid HarvestId { get; set; }
    public string LotCode { get; set; }
    public string PondCode { get; set; }
    public string BatchCode { get; set; }
    public decimal UnaccountedKg { get; set; }
    public DateOnly FollowUpOn { get; set; }
    public DateTime HarvestedAtUtc { get; set; }
}

/// <summary>
/// A batch still in its pond, for Harvests' Ready to harvest table (DEC-249): how big the shrimp are against the target,
/// how much is in the pond, and the earliest day it can be harvested. A planning aid; the farm decides (I-04).
/// </summary>
public class ReadyToHarvestDto
{
    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public string Letter { get; set; }
    public string PondCode { get; set; }
    public string CycleCode { get; set; }
    public int? Doc { get; set; }
    public decimal? CurrentAbwG { get; set; }

    /// <summary>The day of the latest growth sample behind the ABW, if any.</summary>
    public DateOnly? SampleDate { get; set; }

    public decimal? TargetAbwG { get; set; }
    public decimal? EstimatedBiomassKg { get; set; }
    public decimal? EstimatedSurvivalPct { get; set; }

    /// <summary>Kilos already taken out by partial harvests.</summary>
    public decimal HarvestedKg { get; set; }

    /// <summary>Ready (target reached on a sample of the last 14 days), Withdrawal (ready but a treatment's withdrawal period runs), or Growing.</summary>
    public string Readiness { get; set; }

    /// <summary>Today when ready, the withdrawal end, or the maximum-DOC review date; null when the batch has neither a sample at target nor a maximum.</summary>
    public DateOnly? EstimatedDate { get; set; }

    public string DateBasis { get; set; }
    public DateOnly? EarliestSafeHarvestDate { get; set; }
}

/// <summary>
/// Harvests (Ref 7.1, step E): Partial or Total, opened from the batch. The Total harvest marks a Stocked batch Harvested
/// and must be the batch's last harvest. Sales sell from the harvest's kg (DEC-191).
/// Not-sold entries account for harvest kept, given away or lost (DEC-67).
/// </summary>
[AbpAuthorize(PermissionNames.Harvests)]
public class HarvestAppService : CapstoneAppServiceBase
{
    private readonly IRepository<Harvest, Guid> _harvests;
    private readonly IRepository<HarvestDisposal, Guid> _disposals;
    private readonly IRepository<HarvestCrate, Guid> _crates;
    private readonly HarvestLotCoder _lotCoder;
    private readonly IRepository<PondBatch, Guid> _batches;
    private readonly IRepository<SaleLine, Guid> _saleLines;
    private readonly IRepository<Sale, Guid> _sales;
    private readonly TreatmentWithdrawal _withdrawal;
    private readonly IRepository<Capstone.Ponds.PondPreparationRound, Guid> _rounds;
    private readonly BatchDataLoader _loader;
    private readonly IRepository<Farms.FarmSettings, int> _settings;

    public HarvestAppService(IRepository<Harvest, Guid> harvests, IRepository<HarvestDisposal, Guid> disposals,
        IRepository<PondBatch, Guid> batches, IRepository<SaleLine, Guid> saleLines, IRepository<Sale, Guid> sales,
        TreatmentWithdrawal withdrawal, IRepository<HarvestCrate, Guid> crates,
        HarvestLotCoder lotCoder, IRepository<Capstone.Ponds.PondPreparationRound, Guid> rounds, BatchDataLoader loader,
        IRepository<Farms.FarmSettings, int> settings)
    {
        _settings = settings;
        _loader = loader;
        _rounds = rounds;
        _lotCoder = lotCoder;
        _crates = crates;
        _harvests = harvests;
        _disposals = disposals;
        _batches = batches;
        _saleLines = saleLines;
        _sales = sales;
        _withdrawal = withdrawal;
    }

    private static readonly string[] HarvestSortKeys = { "harvestedAt", "totalKg", "harvestType", "lotCode", "pondCode", "soldKg", "unaccountedKg" };

    private IQueryable<Harvest> Filtered(GetHarvestsInput input, TimeZoneInfo zone)
    {
        var query = Query()
            .Where(h => !input.BatchId.HasValue || h.BatchId == input.BatchId)
            .Where(h => !input.HarvestType.HasValue || h.HarvestType == input.HarvestType);
        if (input.CustomerId.HasValue)
        {
            var customerId = input.CustomerId.Value;
            var soldToCustomer = from l in _saleLines.GetAll()
                              join sale in _sales.GetAll() on l.SaleId equals sale.Id
                              where sale.CustomerId == customerId
                              select l.HarvestId;
            query = query.Where(h => soldToCustomer.Contains(h.Id));
        }

        if (input.From.HasValue)
        {
            var fromUtc = FarmClock.StartOfDayUtc(input.From.Value, zone);
            query = query.Where(h => h.HarvestedAtUtc >= fromUtc);
        }

        if (input.To.HasValue)
        {
            var toUtc = FarmClock.StartOfDayUtc(input.To.Value.AddDays(1), zone);
            query = query.Where(h => h.HarvestedAtUtc < toUtc);
        }

        var s = input.Search?.Trim();
        return string.IsNullOrEmpty(s) ? query
            : query.Where(h => h.Batch.BatchCode.Contains(s) || h.Batch.Pond.PondCode.Contains(s) || h.Batch.Cycle.CycleCode.Contains(s) || h.LotCode.Contains(s));
    }

    /// <summary>The filters that need each harvest's sold kilos, which are worked out after the harvests are read.</summary>
    private static List<HarvestDto> ByBalance(List<HarvestDto> harvests, GetHarvestsInput input) =>
        harvests
            .Where(h => !input.SaleStatus.HasValue || h.SaleStatus == input.SaleStatus)
            .Where(h => !input.UnaccountedOnly || h.UnaccountedKg > 0)
            .ToList();

    /// <summary>Every harvest matching the filter, newest first, with its sold kilos.</summary>
    private async Task<List<HarvestDto>> MatchingAsync(GetHarvestsInput input)
    {
        var zone = await Farm.GetTimeZoneAsync();
        return ByBalance(await MapAsync(await Filtered(input, zone).OrderByDescending(h => h.HarvestedAtUtc).ToListAsync()), input);
    }

    /// <summary>Harvests per type for the toolbar: follows every filter except the chosen type.</summary>
    public virtual async Task<List<StatusCountDto>> GetTypeCounts(GetHarvestsInput input)
    {
        input.HarvestType = null;
        if (input.SaleStatus.HasValue || input.UnaccountedOnly)
        {
            return (await MatchingAsync(input)).GroupBy(h => h.HarvestType).Select(g => new StatusCountDto { Status = (int)g.Key, Count = g.Count() }).ToList();
        }

        var zone = await Farm.GetTimeZoneAsync();
        return await Filtered(input, zone).GroupBy(h => h.HarvestType).Select(g => new StatusCountDto { Status = (int)g.Key, Count = g.Count() }).ToListAsync();
    }

    /// <summary>The status code of the "has kilos not yet accounted for" count in <see cref="GetSaleStatusCounts"/>.</summary>
    public const int UnaccountedCountStatus = 9;

    /// <summary>
    /// Harvests per sale status (1 Unsold, 2 Partly sold, 3 Sold) and, as status 9, those with kilos not yet accounted for.
    /// Follows every filter except the sale status and the unaccounted flag.
    /// </summary>
    public virtual async Task<List<StatusCountDto>> GetSaleStatusCounts(GetHarvestsInput input)
    {
        input.SaleStatus = null;
        input.UnaccountedOnly = false;
        var all = await MatchingAsync(input);
        var counts = all.GroupBy(h => h.SaleStatus).Select(g => new StatusCountDto { Status = (int)g.Key, Count = g.Count() }).ToList();
        counts.Add(new StatusCountDto { Status = UnaccountedCountStatus, Count = all.Count(h => h.UnaccountedKg > 0) });
        return counts;
    }

    /// <summary>
    /// One page of harvests (AC-27). Sort keys: harvestedAt (default, newest first), totalKg, harvestType, lotCode, pondCode,
    /// soldKg, unaccountedKg. A sale-status filter or a sort by sold or unaccounted kilos reads every matching harvest
    /// first, because those kilos come from the sales.
    /// </summary>
    public virtual async Task<PagedResultDto<HarvestDto>> GetList(GetHarvestsInput input)
    {
        var sort = SortSpec.Parse(input.Sorting, HarvestSortKeys, "harvestedAt", true);
        if (input.SaleStatus.HasValue || input.UnaccountedOnly || sort.Key is "soldKg" or "unaccountedKg")
        {
            var all = await MatchingAsync(input);
            var sorted = sort.Key switch
            {
                "totalKg" => sort.Apply(all, h => h.TotalKg),
                "harvestType" => sort.Apply(all, h => (int)h.HarvestType),
                "lotCode" => sort.Apply(all, h => h.LotCode ?? string.Empty),
                "pondCode" => sort.Apply(all, h => h.PondCode ?? string.Empty),
                "soldKg" => sort.Apply(all, h => h.SoldKg),
                "unaccountedKg" => sort.Apply(all, h => h.UnaccountedKg),
                _ => sort.Apply(all, h => h.HarvestedAtUtc),
            };
            return sorted.ThenByDescending(h => h.HarvestedAtUtc).ToList().ToPage(input);
        }

        var zone = await Farm.GetTimeZoneAsync();
        var query = Filtered(input, zone);
        var total = await query.CountAsync();
        var ordered = sort.Key switch
        {
            "totalKg" => sort.Apply(query, h => h.TotalKg).ThenByDescending(h => h.HarvestedAtUtc),
            "harvestType" => sort.Apply(query, h => h.HarvestType).ThenByDescending(h => h.HarvestedAtUtc),
            "lotCode" => sort.Apply(query, h => h.LotCode).ThenByDescending(h => h.HarvestedAtUtc),
            "pondCode" => sort.Apply(query, h => h.Batch.Pond.PondCode).ThenByDescending(h => h.HarvestedAtUtc),
            _ => sort.Apply(query, h => h.HarvestedAtUtc),
        };
        var harvests = await ordered.Skip(input.SkipCount).Take(input.MaxResultCount).ToListAsync();
        return new PagedResultDto<HarvestDto>(total, await MapAsync(harvests));
    }

    /// <summary>Every harvest matching the filter, newest first. For CSV export only; not exposed as an API.</summary>
    internal async Task<List<HarvestDto>> ListAllAsync(GetHarvestsInput input) => await MatchingAsync(input);

    /// <summary>
    /// Every batch still in its pond (DEC-249), the ready ones first: those whose latest sample of the last 14 days is at the
    /// target ABW, then by the earliest harvest date. The date never falls before a treatment's withdrawal period ends (DEC-57).
    /// </summary>
    public virtual async Task<List<ReadyToHarvestDto>> GetReadyToHarvest()
    {
        var zone = await Farm.GetTimeZoneAsync();
        var today = FarmClock.Today(zone);
        var batches = await _batches.GetAll().AsNoTracking().Include(b => b.Pond).Include(b => b.Cycle)
            .Where(b => b.Status == BatchStatus.Stocked && b.StockingDate != null).ToListAsync();
        var facts = await _loader.LoadAsync(batches.Select(b => b.Id).ToList(), zone);
        var rows = new List<ReadyToHarvestDto>();
        foreach (var b in batches)
        {
            var f = facts.TryGetValue(b.Id, out var x) ? x : new BatchFacts();
            var ind = IndicatorCalculator.Compute(f, today);
            var sample = f.GrowthSamples.Where(g => g.Date <= today && g.AbwG.HasValue).OrderByDescending(g => g.ObservedAtUtc).FirstOrDefault();
            var atTarget = b.TargetHarvestAbwG.HasValue && sample != null && sample.Date >= today.AddDays(-14) && sample.AbwG.Value >= b.TargetHarvestAbwG.Value;
            var safe = await _withdrawal.EarliestSafeHarvestDateAsync(b.Id, zone);
            DateOnly? date = null;
            string basis = null;
            if (atTarget)
            {
                date = today;
                basis = "Target ABW reached";
            }
            else if (b.MaxCultureDays.HasValue)
            {
                var max = b.StockingDate.Value.AddDays(b.MaxCultureDays.Value);
                date = max < today ? today : max;
                basis = "Review by maximum DOC";
            }

            if (safe.HasValue && safe.Value > today && (date == null || safe.Value > date.Value))
            {
                date = safe.Value;
                basis = (basis == null ? "" : basis + " · ") + "withdrawal period";
            }

            rows.Add(new ReadyToHarvestDto
            {
                BatchId = b.Id, BatchCode = b.BatchCode, Letter = b.Letter, PondCode = b.Pond?.PondCode, CycleCode = b.Cycle?.CycleCode,
                Doc = ind.Doc, CurrentAbwG = ind.CurrentAbwG, SampleDate = sample?.Date, TargetAbwG = b.TargetHarvestAbwG,
                EstimatedBiomassKg = ind.EstimatedBiomassKg, EstimatedSurvivalPct = ind.EstimatedSurvivalPct, HarvestedKg = ind.TotalHarvestKg,
                Readiness = atTarget ? (safe.HasValue && safe.Value > today ? "Withdrawal" : "Ready") : "Growing",
                EstimatedDate = date, DateBasis = basis, EarliestSafeHarvestDate = safe,
            });
        }

        return rows.OrderBy(r => r.Readiness == "Ready" ? 0 : r.Readiness == "Withdrawal" ? 1 : 2)
            .ThenBy(r => r.EstimatedDate ?? DateOnly.MaxValue).ThenBy(r => r.PondCode).ToList();
    }

    public virtual async Task<HarvestDto> Get(Guid id)
    {
        var h = await Query().FirstOrDefaultAsync(x => x.Id == id) ?? throw new UserFriendlyException("Harvest not found.");
        return (await MapAsync(new List<Harvest> { h })).Single();
    }

    [AbpAuthorize(PermissionNames.Harvests_Create)]
    public virtual async Task<HarvestDto> Create(SaveHarvestInput input)
    {
        // Idempotent retries return their saved harvest before checking the batch's current lifecycle state.
        await OneRequestAtATimeAsync("harvest", input.ClientRequestId);
        if (input.ClientRequestId.HasValue && await _harvests.GetAll().AnyAsync(x => x.ClientRequestId == input.ClientRequestId))
        {
            var existing = await _harvests.GetAll().Where(x => x.ClientRequestId == input.ClientRequestId).Select(x => x.Id).FirstAsync();
            return await Get(existing);
        }

        // Serialize all harvests for this batch. This makes the final-harvest check and status transition one atomic
        // decision even when two staff members submit different requests at the same time.
        if (RowLocker != null)
        {
            await RowLocker.LockAsync(RowLockTarget.Batch, input.BatchId);
        }

        var batch = await _batches.FirstOrDefaultAsync(b => b.Id == input.BatchId) ?? throw new UserFriendlyException("Batch not found.");
        batch.EnsureNotClosed();
        if (!batch.CanRecordHarvest())
        {
            throw new UserFriendlyException($"This batch is {batch.Status}; its Final harvest is already recorded.");
        }

        var harvest = new Harvest { Id = Guid.NewGuid(), BatchId = batch.Id, ClientRequestId = input.ClientRequestId };
        var warnings = await ApplyAsync(harvest, batch, input, isNew: true);
        await IssueLotCodeAsync(harvest, batch, warnings);
        await _harvests.InsertAsync(harvest);
        await CurrentUnitOfWork.SaveChangesAsync();
        return await WithWarningsAsync(await Get(harvest.Id), warnings);
    }

    /// <summary>Corrections while the batch is not Closed (D-20). Technicians edit only their own harvests.</summary>
    [AbpAuthorize(PermissionNames.Harvests_Create)]
    public virtual async Task<HarvestDto> Update(SaveHarvestInput input)
    {
        if (!input.Id.HasValue)
        {
            throw new UserFriendlyException("Harvest id is required.");
        }

        // DEC-134: a correction waits for a sale of this harvest that is saving, then checks against what it sold.
        if (RowLocker != null)
        {
            await RowLocker.LockAsync(RowLockTarget.Harvest, input.Id.Value);
        }

        var harvest = await _harvests.GetAll().Include(h => h.Disposals).Include(h => h.Crates).FirstOrDefaultAsync(h => h.Id == input.Id.Value)
                      ?? throw new UserFriendlyException("Harvest not found.");
        Production.Concurrency.Check(harvest.RowVersion, input.RowVersion);
        // Match Create's batch lock so a correction cannot race a new Final harvest.
        if (RowLocker != null)
        {
            await RowLocker.LockAsync(RowLockTarget.Batch, harvest.BatchId);
        }

        var batch = await _batches.GetAsync(harvest.BatchId);
        batch.EnsureNotClosed();
        if (!batch.CanRecordHarvest() && batch.Status != BatchStatus.Harvested)
        {
            throw new UserFriendlyException($"This batch is {batch.Status} and cannot be corrected with another harvest.");
        }
        if (harvest.CreatorUserId != AbpSession.UserId && !await IsGrantedAsync(PermissionNames.Harvests_EditAny))
        {
            throw new AbpAuthorizationException("You can only edit harvests you recorded.");
        }

        if (input.BatchId != Guid.Empty && input.BatchId != harvest.BatchId)
        {
            throw new UserFriendlyException("A harvest cannot move to another batch.");
        }

        // Existing dispositions are historical facts, not editable harvest-form fields. Ignore any stale or
        // modified client copy and use the persisted entries for all balance calculations.
        input.Disposals = harvest.Disposals
            .Select(d => new DisposalInput { Kg = d.Kg, Reason = d.Reason, Note = d.Note })
            .ToList();

        var warnings = await ApplyAsync(harvest, batch, input, isNew: false);
        if (harvest.LotCode == null)
        {
            await IssueLotCodeAsync(harvest, batch, warnings); // e.g. the farm's address was completed since
        }

        await CurrentUnitOfWork.SaveChangesAsync();
        return await WithWarningsAsync(await Get(harvest.Id), warnings);
    }

    /// <summary>
    /// Voids a harvest with a reason (DEC-243, DEC-35): Owner only, while the batch is not Closed and no sale sells from it.
    /// Its crates and not-sold entries go with it; its lot code is never reused. A harvest that emptied the pond returns the
    /// batch to Stocked, unless the pond's preparation for the next batch has started.
    /// </summary>
    [AbpAuthorize(PermissionNames.Production_Manage)]
    public virtual async Task Void(VoidHarvestInput input)
    {
        var reason = input?.Reason?.Trim();
        if (string.IsNullOrEmpty(reason))
        {
            throw new UserFriendlyException("Say why this harvest is void.");
        }

        // Same lock order as corrections and sales: the harvest, then its batch.
        if (RowLocker != null)
        {
            await RowLocker.LockAsync(RowLockTarget.Harvest, input.Id);
        }

        var harvest = await _harvests.GetAll().Include(h => h.Disposals).Include(h => h.Crates).FirstOrDefaultAsync(h => h.Id == input.Id)
                      ?? throw new UserFriendlyException("Harvest not found. It may have been voided already.");
        Production.Concurrency.Check(harvest.RowVersion, input.RowVersion);
        if (RowLocker != null)
        {
            await RowLocker.LockAsync(RowLockTarget.Batch, harvest.BatchId);
        }

        var batch = await _batches.GetAll().Include(b => b.Pond).FirstAsync(b => b.Id == harvest.BatchId);
        batch.EnsureNotClosed();

        var receipts = await (from l in _saleLines.GetAll()
                              join sale in _sales.GetAll() on l.SaleId equals sale.Id
                              where l.HarvestId == harvest.Id
                              select sale.DispatchReceiptNo).Distinct().OrderBy(x => x).ToListAsync();
        if (receipts.Count > 0)
        {
            throw new UserFriendlyException(receipts.Count == 1
                ? $"This harvest is sold on {receipts[0]}. Void that sale first, then void the harvest."
                : $"This harvest is sold on {string.Join(", ", receipts)}. Void those sales first, then void the harvest.");
        }

        if (harvest.EmptiesPond && await _rounds.GetAll().AnyAsync(r => r.PondId == batch.PondId && r.UsedAtUtc == null))
        {
            throw new UserFriendlyException(
                $"Pond {batch.Pond?.PondCode} is being prepared for the next batch. Voiding this harvest would put shrimp back in it. Abandon that preparation round first.");
        }

        harvest.VoidReason = reason;
        if (harvest.EmptiesPond)
        {
            batch.ApplyHarvestOutcome(emptiesPond: false, wasFinal: true);
        }

        await CurrentUnitOfWork.SaveChangesAsync();
        await _harvests.DeleteAsync(harvest);
        if (EntryFlags != null)
        {
            await EntryFlags.CloseAsync(EntryFlagRecord.Harvest, harvest.Id, reason);
        }
    }

    /// <summary>Records an additional not-sold outcome without rewriting earlier disposition entries.</summary>
    [AbpAuthorize(PermissionNames.Harvests_Create)]
    public virtual async Task<HarvestDto> RecordDisposal(RecordDisposalInput input)
    {
        if (input == null || input.HarvestId == Guid.Empty || input.Kg <= 0)
        {
            throw new UserFriendlyException("Choose a harvest and enter not-sold kg greater than zero.");
        }

        if (!Enum.IsDefined(input.Reason))
        {
            throw new UserFriendlyException("Choose a reason for this not-sold entry.");
        }

        if (RowLocker != null)
        {
            await RowLocker.LockAsync(RowLockTarget.Harvest, input.HarvestId);
        }

        var harvest = await _harvests.GetAll()
            .Include(h => h.Disposals)
            .FirstOrDefaultAsync(h => h.Id == input.HarvestId)
            ?? throw new UserFriendlyException("Harvest not found.");

        // Match sale writes and batch closure: the harvest lock is already held, then take the batch lock.
        if (RowLocker != null)
        {
            await RowLocker.LockAsync(RowLockTarget.Batch, harvest.BatchId);
        }

        var batch = await _batches.GetAsync(harvest.BatchId);
        batch.EnsureNotClosed();
        if (harvest.CreatorUserId != AbpSession.UserId && !await IsGrantedAsync(PermissionNames.Harvests_EditAny))
        {
            throw new AbpAuthorizationException("You can only record dispositions for harvests you recorded.");
        }

        var sold = (await SoldByHarvestAsync(new List<Guid> { harvest.Id })).Values.Sum();
        var alreadyNotSold = harvest.Disposals.Sum(d => d.Kg);
        if (sold + alreadyNotSold + input.Kg > harvest.TotalKg)
        {
            throw new UserFriendlyException(
                $"Sold {sold:0.###} kg + already not sold {alreadyNotSold:0.###} kg + this entry {input.Kg:0.###} kg is more than the harvest total of {harvest.TotalKg:0.###} kg.");
        }

        harvest.Disposals.Add(new HarvestDisposal
        {
            HarvestId = harvest.Id,
            TenantId = AbpSession.TenantId ?? throw new AbpAuthorizationException("A farm tenant is required."),
            Kg = input.Kg,
            Reason = input.Reason,
            Note = string.IsNullOrWhiteSpace(input.Note) ? null : input.Note.Trim(),
        });

        await CurrentUnitOfWork.SaveChangesAsync();
        return await Get(harvest.Id);
    }

    /// <summary>
    /// Gives the harvest its lot code (DEC-83) from the farm-local harvest date. When the farm's address does not allow one
    /// yet, the harvest still saves (flag-never-block) and says what to fix; the code is given on its next save.
    /// </summary>
    private async Task IssueLotCodeAsync(Harvest harvest, PondBatch batch, List<WarningDto> warnings)
    {
        var day = FarmClock.LocalDate(harvest.HarvestedAtUtc, await Farm.GetTimeZoneAsync());
        var lot = await _lotCoder.IssueAsync(Farm.TenantId, batch.PondId, day);
        harvest.LotCode = lot.Code;
        if (lot.Problem != null)
        {
            warnings.Add(new WarningDto { Kind = "LotCode", Message = $"No lot code yet. {lot.Problem} Then open this harvest and save it again to get its lot code." });
        }
    }

    /// <summary>
    /// Harvests whose unsold kilos are due for a follow-up, oldest follow-up first, for the dashboard (DEC-140). Closed batches
    /// are left out: Close Batch already lists their unsold kilos. Nothing here changes a record.
    /// </summary>
    internal async Task<List<HarvestFollowUpDto>> GetFollowUpsDueAsync()
    {
        var open = await Query().Where(h => h.Batch.Status != BatchStatus.Closed).ToListAsync();
        return (await MapAsync(open)).Where(h => h.FollowUpDue)
            .OrderBy(h => h.FollowUpOn).ThenBy(h => h.HarvestedAtUtc)
            .Select(h => new HarvestFollowUpDto
            {
                HarvestId = h.Id, LotCode = h.LotCode, PondCode = h.PondCode, BatchCode = h.BatchCode,
                UnaccountedKg = h.UnaccountedKg, FollowUpOn = h.FollowUpOn!.Value, HarvestedAtUtc = h.HarvestedAtUtc,
            }).ToList();
    }

    /// <summary>DEC-278: the kinds of container the farm weighs harvests in. A farm with none saved gets the four common ones.</summary>
    public virtual async Task<List<string>> GetContainerNames()
    {
        var settings = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId);
        return ReadContainerNames(settings?.HarvestContainersJson);
    }

    /// <summary>DEC-278: replaces the farm's list. Harvests keep the container they were saved with, even when it leaves the list.</summary>
    [AbpAuthorize(PermissionNames.Harvests_EditAny)]
    public virtual async Task<List<string>> SaveContainerNames(SaveHarvestContainersInput input)
    {
        var names = new List<string>();
        foreach (var raw in input?.Names ?? new List<string>())
        {
            var name = NameText.Tidy(raw);
            if (name.Length == 0)
            {
                continue;
            }
            if (name.Length > HarvestCrate.MaxContainerNameLength)
            {
                throw new UserFriendlyException($"'{name}' is too long. Use {HarvestCrate.MaxContainerNameLength} characters or fewer.");
            }
            if (names.Any(n => string.Equals(n, name, StringComparison.OrdinalIgnoreCase)))
            {
                throw new UserFriendlyException($"'{name}' is in the list twice. Remove one of them.");
            }
            names.Add(Capitalized(name));
        }
        if (names.Count > MaxContainerNames)
        {
            throw new UserFriendlyException($"The farm can have up to {MaxContainerNames} harvest containers.");
        }

        var settings = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId)
            ?? throw new UserFriendlyException("Save the farm settings once before changing the harvest containers.");
        settings.HarvestContainersJson = System.Text.Json.JsonSerializer.Serialize(names);
        await CurrentUnitOfWork.SaveChangesAsync();
        return names;
    }

    private const int MaxContainerNames = 30;

    private static List<string> ReadContainerNames(string json)
    {
        try
        {
            var list = System.Text.Json.JsonSerializer.Deserialize<List<string>>(
                string.IsNullOrWhiteSpace(json) ? Farms.FarmSettings.DefaultHarvestContainersJson : json) ?? new();
            return list.Select(NameText.Tidy).Where(n => n.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        }
        catch (System.Text.Json.JsonException)
        {
            return System.Text.Json.JsonSerializer.Deserialize<List<string>>(Farms.FarmSettings.DefaultHarvestContainersJson);
        }
    }

    private static string Capitalized(string name) => name.Length == 0 ? name : char.ToUpperInvariant(name[0]) + name[1..];

    /// <summary>A container name as saved: tidied, spelled as on the farm's list when it is there, else with a capital first letter.</summary>
    private static string ContainerNameFrom(string raw, List<string> known)
    {
        var name = NameText.Tidy(raw);
        if (name.Length == 0)
        {
            return null;
        }
        if (name.Length > HarvestCrate.MaxContainerNameLength)
        {
            throw new UserFriendlyException($"The container name '{name}' is too long. Use {HarvestCrate.MaxContainerNameLength} characters or fewer.");
        }
        return known.FirstOrDefault(k => string.Equals(k, name, StringComparison.OrdinalIgnoreCase)) ?? Capitalized(name);
    }

    /// <summary>DEC-278: a container typed on a harvest joins the farm's list, while the list has room.</summary>
    private async Task RememberContainersAsync(List<string> known, IEnumerable<string> used)
    {
        var added = used.Where(n => n != null && !known.Any(k => string.Equals(k, n, StringComparison.OrdinalIgnoreCase)))
            .Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        if (added.Count == 0)
        {
            return;
        }
        var settings = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId);
        if (settings == null)
        {
            return;
        }
        var list = known.Concat(added).Take(MaxContainerNames).ToList();
        settings.HarvestContainersJson = System.Text.Json.JsonSerializer.Serialize(list);
    }

    private IQueryable<Harvest> Query() => _harvests.GetAll().AsNoTracking()
        .Include(h => h.Disposals)
        .Include(h => h.Crates)
        .Include(h => h.Batch).ThenInclude(b => b.Pond)
        .Include(h => h.Batch).ThenInclude(b => b.Cycle);

    private async Task<List<WarningDto>> ApplyAsync(Harvest harvest, PondBatch batch, SaveHarvestInput input, bool isNew)
    {
        var warnings = new List<WarningDto>();
        if (!Enum.IsDefined(input.HarvestType))
        {
            throw new UserFriendlyException("Choose Partial, Final or Emergency harvest.");
        }

        // A Final harvest is a physical declaration that the pond is empty, not just a harvest-type selection.
        // Require an explicit confirmation on both create and edit; the server is authoritative.
        if (input.HarvestType == HarvestType.Total && !input.PondEmptiedConfirmed)
        {
            throw new UserFriendlyException("Confirm that no shrimp remain in the pond after this Final harvest.");
        }

        // DEC-140: an Emergency harvest says whether shrimp are left and why. Only that answer decides whether the pond is emptied.
        if (input.HarvestType == HarvestType.Emergency)
        {
            if (!input.ShrimpLeft.HasValue)
            {
                throw new UserFriendlyException("Say whether there are still shrimp in the pond after the emergency harvest.");
            }

            if (!input.EmergencyReason.HasValue || !Enum.IsDefined(input.EmergencyReason.Value))
            {
                throw new UserFriendlyException("Choose why the emergency harvest was made.");
            }

            if (input.EmergencyReason == EmergencyReason.Other && string.IsNullOrWhiteSpace(input.EmergencyNote))
            {
                throw new UserFriendlyException("Describe the reason for the emergency harvest.");
            }
        }

        var emptiesPond = input.HarvestType == HarvestType.Total || (input.HarvestType == HarvestType.Emergency && input.ShrimpLeft == false);

        var zone = await Farm.GetTimeZoneAsync();
        var at = FarmClock.ToUtc(input.HarvestedAt);
        if (at > DateTime.UtcNow.AddMinutes(5))
        {
            throw new UserFriendlyException("The harvest time cannot be in the future.");
        }

        var day = FarmClock.LocalDate(at, zone);
        if (input.FollowUpOn.HasValue && input.FollowUpOn.Value < day)
        {
            throw new UserFriendlyException("The follow-up day cannot be before the harvest date.");
        }

        if (batch.StockingDate.HasValue && day < batch.StockingDate.Value)
        {
            throw new UserFriendlyException($"The harvest date cannot be before the stocking date ({batch.StockingDate:MMM d, yyyy}).");
        }

        if (!isNew)
        {
            // DEC-243: a sale is dated on or after its harvest, so a correction cannot move the harvest past its first sale.
            var firstSale = await (from l in _saleLines.GetAll()
                                   join sale in _sales.GetAll() on l.SaleId equals sale.Id
                                   where l.HarvestId == harvest.Id
                                   orderby sale.SaleDate
                                   select new { sale.SaleDate, sale.DispatchReceiptNo }).FirstOrDefaultAsync();
            if (firstSale != null && day > firstSale.SaleDate)
            {
                throw new UserFriendlyException($"This harvest is sold on {firstSale.DispatchReceiptNo}, dated {firstSale.SaleDate:MMM d, yyyy}. The harvest date cannot be after it.");
            }

            // DEC-243: making a Final harvest Partial puts shrimp back in the pond; not once the next batch's preparation started.
            if (harvest.EmptiesPond && !emptiesPond && await _rounds.GetAll().AnyAsync(r => r.PondId == batch.PondId && r.UsedAtUtc == null))
            {
                throw new UserFriendlyException("The pond is being prepared for the next batch, so this harvest must stay the Final harvest. Abandon that preparation round first to change it.");
            }
        }

        // One harvest that empties the pond per batch (a Final harvest, or an Emergency one with no shrimp left), and it is the
        // batch's last harvest (DEC-51, DEC-140).
        var others = await _harvests.GetAll().AsNoTracking().Where(h => h.BatchId == batch.Id && h.Id != harvest.Id)
            .Select(h => new { h.HarvestType, h.ShrimpLeft, h.HarvestedAtUtc }).ToListAsync();
        var otherFinal = others.FirstOrDefault(o => o.HarvestType == HarvestType.Total || (o.HarvestType == HarvestType.Emergency && o.ShrimpLeft == false));
        if (emptiesPond && otherFinal != null)
        {
            throw new UserFriendlyException("This batch already has its Final harvest (a Final harvest, or an Emergency harvest with no shrimp left). Record this one as Partial, or correct that harvest.");
        }

        if (otherFinal != null && day > FarmClock.LocalDate(otherFinal.HarvestedAtUtc, zone))
        {
            throw new UserFriendlyException($"The batch had its Final harvest on {FarmClock.LocalDate(otherFinal.HarvestedAtUtc, zone):MMM d, yyyy}; a harvest cannot be dated after it.");
        }

        if (emptiesPond && others.Any(o => FarmClock.LocalDate(o.HarvestedAtUtc, zone) > day))
        {
            throw new UserFriendlyException("The Final harvest must be the batch's last harvest; another harvest is dated after it.");
        }

        // Crate tally (DEC-80): when weighed container by container, the total is their sum and the count their number.
        var crates = input.Crates ?? new List<CrateInput>();
        if (crates.Count > HarvestCrate.MaxCrates)
        {
            throw new UserFriendlyException($"A harvest can have at most {HarvestCrate.MaxCrates} containers.");
        }

        if (crates.Any(c => c.Kg <= 0))
        {
            throw new UserFriendlyException("Each container must weigh more than zero kg.");
        }

        // DEC-278: the harvest's container, and each row's when the tally mixes kinds; a row left blank takes the harvest's.
        var known = await GetContainerNames();
        var containerName = ContainerNameFrom(input.ContainerName, known);
        var tally = crates.Select((c, i) => new HarvestCrate
        {
            CrateNo = i + 1,
            Kg = c.Kg,
            ContainerName = ContainerNameFrom(c.ContainerName, known) ?? containerName,
        }).ToList();
        await RememberContainersAsync(known, tally.Select(c => c.ContainerName).Prepend(containerName));

        if (crates.Count > 0)
        {
            input.TotalKg = tally.Sum(c => c.Kg);
            input.Boxes = crates.Count;
        }

        // ABW sample (DEC-144): every harvest records both fields, and together they set the ABW.
        if (!input.AbwSampleWeightG.HasValue || !input.AbwSamplePieces.HasValue)
        {
            throw new UserFriendlyException("Enter the sample weight and the number of shrimp counted in the sample.");
        }

        var abw = Harvest.AbwFromSample(input.AbwSampleWeightG.Value, input.AbwSamplePieces.Value);
        if (abw < 0.01m || abw > 60m)
        {
            throw new UserFriendlyException($"The sample gives an ABW of {abw:0.##} g; it must be between 0.01 and 60 g. Check the weight (in grams) and the piece count.");
        }

        input.AbwG = abw;

        if (input.FinalCount.HasValue && batch.PlCountStocked.HasValue && input.FinalCount.Value > batch.PlCountStocked.Value)
        {
            throw new UserFriendlyException($"The final count cannot be more than the stocking count ({batch.PlCountStocked:N0}).");
        }

        // DEC-191: sales sell from the harvest's kg; a correction cannot take the total below what is already sold.
        var soldTotal = isNew ? 0m : (await SoldByHarvestAsync(new List<Guid> { harvest.Id })).Values.Sum();

        // Not-sold entries: Σ sold + Σ not sold ≤ total (DEC-67).
        var disposals = isNew ? input.Disposals ?? new List<DisposalInput>() : harvest.Disposals
            .Select(d => new DisposalInput { Kg = d.Kg, Reason = d.Reason, Note = d.Note }).ToList();
        if (disposals.Any(d => !Enum.IsDefined(d.Reason)))
        {
            throw new UserFriendlyException("Choose a reason for each not-sold entry.");
        }

        var notSold = disposals.Sum(d => d.Kg);
        if (soldTotal + notSold > input.TotalKg)
        {
            throw new UserFriendlyException($"Sold {soldTotal:0.###} kg + not sold {notSold:0.###} kg is more than the harvest total of {input.TotalKg:0.###} kg.");
        }

        var wasFinal = !isNew && harvest.EmptiesPond;
        harvest.HarvestedAtUtc = at;
        harvest.HarvestType = input.HarvestType;
        var emergency = input.HarvestType == HarvestType.Emergency;
        harvest.ShrimpLeft = emergency ? input.ShrimpLeft : null;
        harvest.EmergencyReason = emergency ? input.EmergencyReason : null;
        harvest.EmergencyNote = emergency && !string.IsNullOrWhiteSpace(input.EmergencyNote) ? input.EmergencyNote.Trim() : null;
        harvest.FollowUpOn = input.FollowUpOn;
        harvest.TotalKg = input.TotalKg;
        harvest.Boxes = input.Boxes;
        harvest.ContainerName = containerName;
        harvest.AbwG = input.AbwG;
        harvest.UseHarvestAbwForBiomass = input.HarvestType == HarvestType.Partial && input.AbwG.HasValue && input.UseHarvestAbwForBiomass;
        harvest.AbwSampleWeightG = input.AbwSampleWeightG;
        harvest.AbwSamplePieces = input.AbwSamplePieces;
        harvest.FinalCount = input.FinalCount;

        // Dispositions are append-only after harvest creation. Corrections use RecordDisposal rather than
        // replacing the audit history whenever the harvest's weighing details are edited.
        if (isNew)
        {
            foreach (var d in disposals)
            {
                harvest.Disposals.Add(new HarvestDisposal { HarvestId = harvest.Id, TenantId = AbpSession.TenantId ?? throw new AbpAuthorizationException("A farm tenant is required."), Kg = d.Kg, Reason = d.Reason, Note = string.IsNullOrWhiteSpace(d.Note) ? null : d.Note.Trim() });
            }
        }

        // A crate on a dispatch receipt (DEC-86) keeps its number and weight, because the customer's receipt lists it.
        // The tally is replaced as a whole, so each such crate's sale is carried to the new row with the same number.
        foreach (var dispatched in harvest.Crates.Where(c => c.SaleId.HasValue))
        {
            var same = tally.FirstOrDefault(c => c.CrateNo == dispatched.CrateNo);
            if (same == null || same.Kg != dispatched.Kg)
            {
                throw new UserFriendlyException($"Container {dispatched.CrateNo} is on a dispatch receipt, so it cannot be removed, renumbered or re-weighed. Take it off the sale first.");
            }

            same.SaleId = dispatched.SaleId;
            same.SaleKg = dispatched.SaleKg;
        }

        foreach (var c in harvest.Crates.ToList())
        {
            harvest.Crates.Remove(c);
            await _crates.DeleteAsync(c);
        }

        // New child rows get no Id here: EF Core treats a row with a key already set as existing and would update it.
        foreach (var c in tally)
        {
            c.HarvestId = harvest.Id;
            harvest.Crates.Add(c);
        }

        // Emergency harvest is an event type, never a failure. Only whether shrimp remain determines whether
        // the harvest ends a normal Stocked batch; the domain method also preserves legacy incident status.
        batch.ApplyHarvestOutcome(emptiesPond, wasFinal);

        return warnings;
    }

    /// <summary>DEC-57 withdrawal check and the dead-at-harvest check, after the harvest is saved.</summary>
    private async Task<HarvestDto> WithWarningsAsync(HarvestDto dto, List<WarningDto> warnings)
    {
        dto.Warnings.AddRange(warnings);
        var zone = await Farm.GetTimeZoneAsync();
        // DEC-188: dead at harvest above the harvested pieces stays on the harvest until it is answered.
        if (EntryFlags != null)
        {
            await EntryFlags.SyncAsync(EntryFlagRecord.Harvest, dto.Id, dto.BatchId, FarmClock.LocalDate(dto.HarvestedAtUtc, zone), dto.HarvestType switch { HarvestType.Total => "Final harvest", HarvestType.Emergency => "Emergency harvest", _ => "Partial harvest" }, warnings);
            await CurrentUnitOfWork.SaveChangesAsync();
        }

        var safe = await _withdrawal.EarliestSafeHarvestDateAsync(dto.BatchId, zone);
        var day = FarmClock.LocalDate(dto.HarvestedAtUtc, zone);
        if (safe.HasValue && day < safe.Value)
        {
            dto.Warnings.Add(new WarningDto
            {
                Kind = "Withdrawal",
                Message = $"This harvest ({day:MMM d, yyyy}) is before the earliest safe harvest date ({safe:MMM d, yyyy}) from a treatment's withdrawal period. Check before selling the shrimp for food.",
            });
        }

        return dto;
    }

    /// <summary>Kg sold from each harvest on sales that are not voided (DEC-191).</summary>
    internal async Task<Dictionary<Guid, decimal>> SoldByHarvestAsync(List<Guid> harvestIds)
    {
        return await (from l in _saleLines.GetAll()
                      join s in _sales.GetAll() on l.SaleId equals s.Id
                      where harvestIds.Contains(l.HarvestId)
                      group l by l.HarvestId into g
                      select new { g.Key, Kg = g.Sum(x => x.Kg) }).ToDictionaryAsync(x => x.Key, x => x.Kg);
    }

    private async Task<List<HarvestDto>> MapAsync(List<Harvest> harvests)
    {
        var zone = await Farm.GetTimeZoneAsync();
        var sold = await SoldByHarvestAsync(harvests.Select(h => h.Id).ToList());
        var names = await GetUserNamesAsync(harvests.Select(h => h.CreatorUserId)
            .Concat(harvests.SelectMany(h => h.Disposals).Select(d => d.CreatorUserId)));
        var canEditAny = await IsGrantedAsync(PermissionNames.Harvests_EditAny);
        var canCreate = await IsGrantedAsync(PermissionNames.Harvests_Create);
        var canVoid = await IsGrantedAsync(PermissionNames.Production_Manage);
        var followUpDays = (await Farm.GetSettingsAsync()).UnsoldFollowUpDays;
        // The sale of each dispatched crate, for the tally's Sale column (DEC-235). Voided sales are filtered out.
        var crateSaleIds = harvests.SelectMany(h => h.Crates).Where(c => c.SaleId.HasValue).Select(c => c.SaleId.Value).Distinct().ToList();
        var crateSales = crateSaleIds.Count == 0
            ? new Dictionary<Guid, (string No, string Customer)>()
            : (await _sales.GetAll().AsNoTracking().Where(s => crateSaleIds.Contains(s.Id))
                .Select(s => new { s.Id, s.DispatchReceiptNo, Customer = s.Customer.Name }).ToListAsync())
                .ToDictionary(s => s.Id, s => (No: s.DispatchReceiptNo, Customer: s.Customer));
        var today = FarmClock.Today(zone);
        return harvests.Select(h =>
        {
            var soldKg = sold.TryGetValue(h.Id, out var kg) ? kg : 0m;
            var notSold = h.Disposals.Sum(d => d.Kg);
            DateOnly? followUpOn = h.TotalKg - soldKg - notSold > 0
                ? h.FollowUpOn ?? FarmClock.LocalDate(h.HarvestedAtUtc, zone).AddDays(followUpDays)
                : null;
            return new HarvestDto
            {
                RowVersion = Production.Concurrency.Encode(h.RowVersion),
                Id = h.Id, BatchId = h.BatchId, BatchCode = h.Batch?.BatchCode, PondCode = h.Batch?.Pond?.PondCode, CycleCode = h.Batch?.Cycle?.CycleCode,
                BatchStatus = h.Batch?.Status ?? BatchStatus.Stocked, HarvestedAtUtc = h.HarvestedAtUtc, HarvestType = h.HarvestType, ShrimpLeft = h.ShrimpLeft, EmergencyReason = h.EmergencyReason, EmergencyNote = h.EmergencyNote, TotalKg = h.TotalKg, LotCode = h.LotCode,
                Boxes = h.Boxes, ContainerName = h.ContainerName, AbwG = h.AbwG, UseHarvestAbwForBiomass = h.UseHarvestAbwForBiomass, AbwSampleWeightG = h.AbwSampleWeightG, AbwSamplePieces = h.AbwSamplePieces, FinalCount = h.FinalCount,
                Disposals = h.Disposals.OrderBy(d => d.CreationTime).Select(d => new DisposalDto
                {
                    Id = d.Id, Kg = d.Kg, Reason = d.Reason, Note = d.Note, CreationTime = d.CreationTime,
                    RecordedBy = NameOf(names, d.CreatorUserId),
                }).ToList(),
                Crates = h.Crates.OrderBy(c => c.CrateNo)
                    .Select(c => new CrateDto
                    {
                        CrateNo = c.CrateNo, Kg = c.Kg, ContainerName = c.ContainerName, SaleId = c.SaleId,
                        SaleKg = c.SaleKg,
                        DispatchReceiptNo = c.SaleId.HasValue && crateSales.TryGetValue(c.SaleId.Value, out var cs) ? cs.No : null,
                        CustomerName = c.SaleId.HasValue && crateSales.TryGetValue(c.SaleId.Value, out var cn) ? cn.Customer : null,
                    })
                    .ToList(),
                HarvestedPieces = Math.Round(IndicatorCalculator.HarvestedPieces(HarvestFact.From(h, FarmClock.LocalDate(h.HarvestedAtUtc, zone)), null), 0, MidpointRounding.AwayFromZero),
                SoldKg = soldKg, NotSoldKg = notSold, UnaccountedKg = Math.Max(0, h.TotalKg - soldKg - notSold),
                FollowUpOn = followUpOn, FollowUpDue = followUpOn.HasValue && followUpOn.Value <= today, FollowUpChosenOn = h.FollowUpOn,
                SaleStatus = soldKg <= 0 ? HarvestSaleStatus.Unsold : h.TotalKg - soldKg - notSold >= 0.001m ? HarvestSaleStatus.PartlySold : HarvestSaleStatus.Sold,
                RecordedBy = NameOf(names, h.CreatorUserId), CreationTime = h.CreationTime,
                CanEdit = canCreate && h.Batch?.Status != BatchStatus.Closed && (canEditAny || h.CreatorUserId == AbpSession.UserId),
                CanVoid = canVoid && h.Batch?.Status != BatchStatus.Closed,
            };
        }).ToList();
    }
}
