using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Production.Dto;
using Capstone.Domain;
using Capstone.Ponds;
using Capstone.Production;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Resources;

public class FryDeliveryEditDto : IFryCountInput
{
    public Guid Id { get; set; }
    public Guid HatcheryId { get; set; }

#nullable enable
    [StringLength(FryDelivery.MaxReceiptNoLength)]
    public string? FryReceiptNo { get; set; }
#nullable restore

    public DateOnly DeliveryDate { get; set; }

    [Range(1, 60, ErrorMessage = "PL age must be between 1 and 60 days.")]
    public int? PlAgeDays { get; set; }

    /// <summary>PL counted at the farm; required once the fry have arrived, empty for an order (DEC-131).</summary>
    [Range(1, FryDelivery.MaxPl, ErrorMessage = "PL counted at the farm must be between 1 and 10,000,000.")]
    public long? PlReceived { get; set; }

    /// <summary>Create as Received only: when the fry arrived (defaults to now). Its farm date becomes the delivery date.</summary>
    public DateTime? ReceivedAt { get; set; }

    /// <summary>PL ordered from the hatchery, optional (DEC-93).</summary>
    [Range(1, FryDelivery.MaxPl, ErrorMessage = "PL ordered (pcs) must be between 1 and 10,000,000.")]
    public long? PlOrdered { get; set; }

    [Range(0, 1000000000)]
    public decimal? CostPhp { get; set; }

    [StringLength(FryDelivery.MaxNotesLength)]
    public string Notes { get; set; }

    [StringLength(FryDelivery.MaxPermitLength)]
    public string SfscNo { get; set; }

    /// <summary>Create only: Received (logged at the gate), or Ordered for an order not yet here (DEC-131, DEC-180).</summary>
    public FryDeliveryStatus InitialStatus { get; set; } = FryDeliveryStatus.Ordered;

    public string RowVersion { get; set; }
    public List<FryDeliveryPondAllocationInput> PondAllocations { get; set; }

    /// <summary>How PL counted was reached (DEC-256). Null leaves the bags as they were (and PL counted is taken as typed).</summary>
    public FryCountMethod? CountMethod { get; set; }

    [Range(1, FryBags.Max, ErrorMessage = "Bags received must be between 1 and 1,000.")]
    public int? BagCount { get; set; }


    /// <summary>Bag by bag (DEC-256): one row per bag, numbered 1 to the bags received.</summary>
    public List<FryBagInput> Bags { get; set; }
}

/// <summary>The bag fields shared by recording, receiving and editing a delivery (DEC-256).</summary>
public interface IFryCountInput
{
    FryCountMethod? CountMethod { get; }
    int? BagCount { get; set; }
    List<FryBagInput> Bags { get; }
}

public class FryBagInput
{
    [Range(1, FryBags.Max)]
    public int BagNo { get; set; }

    [Range(1, FryDelivery.MaxPl, ErrorMessage = "PL in a bag must be between 1 and 10,000,000.")]
    public long PlCount { get; set; }
}

public class FryDeliveryBagDto
{
    public int BagNo { get; set; }
    public long PlCount { get; set; }
}

public class FryDeliveryPondAllocationInput { public Guid PondId { get; set; } [Range(1, FryDelivery.MaxPl)] public long PlannedPlCount { get; set; } }
public class FryDeliveryPondAllocationDto { public Guid Id { get; set; } public Guid PondId { get; set; } public string PondCode { get; set; } public string PondName { get; set; } public long PlannedPlCount { get; set; } public DateTime? ReleasedAtUtc { get; set; } public DateTime? FulfilledAtUtc { get; set; } public Guid? PondBatchId { get; set; } public string PreparationState { get; set; } } // DEC-261: Prepared, Being prepared, or Not being prepared
public class FryDeliveryPondOptionDto { public Guid Id { get; set; } public string PondCode { get; set; } public string Name { get; set; } public bool IsReserved { get; set; } public string ReservedByDelivery { get; set; } public Guid? ReservedByDeliveryId { get; set; } public string PreparationState { get; set; } } // DEC-261: Prepared or Being prepared

/// <summary>DEC-261: a delivery's planned ponds, changed on its Ponds tab until stocking from it is finished.</summary>
public class UpdatePondPlanInput
{
    public Guid DeliveryId { get; set; }
    public List<FryDeliveryPondAllocationInput> PondAllocations { get; set; } = new();
}

public class FryDeliveryDto
{
    public Guid Id { get; set; }
    public Guid HatcheryId { get; set; }
    public string HatcheryName { get; set; }
    public string HatcheryShortCode { get; set; }
    public string FryReceiptNo { get; set; }
    /// <summary>DEC-265: the farm's reference, "SNA-260913"; empty while on order.</summary>
    public string FarmReference { get; set; }
    public DateOnly DeliveryDate { get; set; }
    public int? PlAgeDays { get; set; }
    public long? PlReceived { get; set; }
    public DateTime? ReceivedAtUtc { get; set; }
    public long? PlOrdered { get; set; }
    public decimal? CostPhp { get; set; }
    public string Notes { get; set; }
    public string SfscNo { get; set; }
    public FryCountMethod CountMethod { get; set; }
    public int? BagCount { get; set; }
    public FryDeliveryStatus Status { get; set; }

    /// <summary>Finish stocking was recorded (DEC-63).</summary>
    public bool IsStockingFinished { get; set; }

    public DateTime? StockingFinishedAtUtc { get; set; }

    /// <summary>PL recorded as not stocked at Finish stocking.</summary>
    public long PlNotStocked { get; set; }
    public DateTime StatusChangedAtUtc { get; set; }

    /// <summary>True when a production cycle uses this delivery (shown as "Stocked").</summary>
    public bool IsStocked { get; set; }

    public Guid? CycleId { get; set; }
    public string CycleCode { get; set; }
    public long PlStocked { get; set; }
    public long PlLeft { get; set; }
    public string RowVersion { get; set; }
    public List<FryDeliveryPondAllocationDto> PondAllocations { get; set; } = new();
}

public class FryDeliveryDetailDto : FryDeliveryDto
{
    public List<FryDeliveryStatusChangeDto> History { get; set; } = new();
    public List<ShortfallDto> Shortfalls { get; set; } = new();

    /// <summary>Bag by bag (DEC-256): the PL in each bag.</summary>
    public List<FryDeliveryBagDto> Bags { get; set; } = new();

    /// <summary>DEC-260: the batches stocked from this delivery, one a pond, oldest first.</summary>
    public List<FryDeliveryStockedBatchDto> StockedBatches { get; set; } = new();
    public string StockingFinishedBy { get; set; }
    public bool CanEdit { get; set; }
    public bool CanUpdateStatus { get; set; }

    /// <summary>Owner; a cycle uses the delivery and stocking is not finished yet (DEC-63).</summary>
    public bool CanFinishStocking { get; set; }
}

/// <summary>A batch stocked from a delivery (DEC-260): where the fry went.</summary>
public class FryDeliveryStockedBatchDto
{
    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public Guid PondId { get; set; }
    public string PondCode { get; set; }
    public string PondName { get; set; }
    public DateOnly? StockingDate { get; set; }
    public long PlStocked { get; set; }
    public int Status { get; set; }
}

public class ShortfallDto
{
    public ShortfallReason Reason { get; set; }
    public long Count { get; set; }
    public string Note { get; set; }
}

public class ShortfallInput
{
    public ShortfallReason Reason { get; set; }

    [Range(1, FryDelivery.MaxPl)]
    public long Count { get; set; }

    [StringLength(FryDeliveryShortfall.MaxNoteLength)]
    public string Note { get; set; }
}

public class FinishStockingInput
{
    public Guid DeliveryId { get; set; }

    /// <summary>PL not stocked, by reason. Stocked + not stocked must equal PL received.</summary>
    public List<ShortfallInput> Shortfalls { get; set; } = new();

    /// <summary>DEC-262: when stocking was finished (ISO with offset); empty means now. Not before the last stocking.</summary>
    public DateTime? FinishedAt { get; set; }

    public string RowVersion { get; set; }
}

/// <summary>A delivery from an earlier day with PL not stocked yet, shown as "Finish stocking" on the Owner's dashboard (DEC-76).</summary>
public class OpenDeliveryDto
{
    public Guid Id { get; set; }
    public string FryReceiptNo { get; set; }
    /// <summary>DEC-265: the farm's reference, "SNA-260913"; empty while on order.</summary>
    public string FarmReference { get; set; }
    public string HatcheryName { get; set; }
    public string HatcheryShortCode { get; set; }
    public DateOnly DeliveryDate { get; set; }
    public DateTime? ReceivedAtUtc { get; set; }
    public long PlReceived { get; set; }
    public long PlStocked { get; set; }
    public Guid? CycleId { get; set; }
    public string CycleCode { get; set; }
}

/// <summary>An order still to arrive (DEC-185): for the Overview's Fry expected list and the overdue reminder.</summary>
public class ExpectedDeliveryDto
{
    public Guid Id { get; set; }
    public string HatcheryName { get; set; }
    public DateOnly DeliveryDate { get; set; }
    public long? PlOrdered { get; set; }
    public int? PlAgeDays { get; set; }
    public List<string> PondCodes { get; set; } = new();
    public bool IsOverdue { get; set; }
}

public class FryDeliveryStatusChangeDto
{
    public FryDeliveryStatus Status { get; set; }
    public DateTime ChangedAtUtc { get; set; }
    public string ChangedBy { get; set; }
    public string Note { get; set; }
}

public class ReceiveFryInput : IFryCountInput
{
    public Guid DeliveryId { get; set; }

    [StringLength(FryDelivery.MaxReceiptNoLength)]
    public string FryReceiptNo { get; set; }

    /// <summary>When the fry arrived (defaults to now); not in the future, not before the previous step.</summary>
    public DateTime? ReceivedAt { get; set; }

    /// <summary>The total on the hatchery's receipt (DEC-202); left as it was when empty.</summary>
    [Range(0, 100000000)]
    public decimal? CostPhp { get; set; }

    /// <summary>Typed with Total; worked out from the bags with Per bag (DEC-256).</summary>
    [Range(1, FryDelivery.MaxPl, ErrorMessage = "PL counted at the farm must be between 1 and 10,000,000.")]
    public long? PlReceived { get; set; }

    [Range(1, 60, ErrorMessage = "PL age must be between 1 and 60 days.")]
    public int? PlAgeDays { get; set; }

    [StringLength(FryDelivery.MaxPermitLength)]
    public string SfscNo { get; set; }

    [StringLength(FryDeliveryStatusChange.MaxNoteLength)]
    public string Note { get; set; }

    /// <summary>How PL counted was reached (DEC-256). Null leaves the bags as they were (and PL counted is taken as typed).</summary>
    public FryCountMethod? CountMethod { get; set; }

    [Range(1, FryBags.Max, ErrorMessage = "Bags received must be between 1 and 1,000.")]
    public int? BagCount { get; set; }


    /// <summary>Bag by bag (DEC-256): one row per bag, numbered 1 to the bags received.</summary>
    public List<FryBagInput> Bags { get; set; }
}

public class UndoDeliveryStepInput
{
    public Guid DeliveryId { get; set; }

    [StringLength(FryDeliveryStatusChange.MaxNoteLength)]
    public string Reason { get; set; }
}

public class UpdateFryDeliveryStatusInput
{
    public Guid DeliveryId { get; set; }
    public FryDeliveryStatus Status { get; set; }

    /// <summary>When the change happened (defaults to now); not in the future.</summary>
    public DateTime? ChangedAt { get; set; }

    [StringLength(FryDeliveryStatusChange.MaxNoteLength)]
    public string Note { get; set; }
}

public class GetFryDeliveriesInput : PagedInput
{
    public Guid? HatcheryId { get; set; }
    public FryDeliveryStatus? Status { get; set; }
}

public class SaveFryDeliveryResult
{
    public Guid Id { get; set; }
    public List<WarningDto> Warnings { get; set; } = new();
}

/// <summary>Fry deliveries (Log Fries, Ref 3.1a, AC-06). Owners record and edit; Owners and Technicians update the status.</summary>
[AbpAuthorize(PermissionNames.FryDeliveries)]
public class FryDeliveryAppService : CapstoneAppServiceBase
{
    private readonly IRepository<FryDelivery, Guid> _deliveries;
    private readonly IRepository<FryDeliveryStatusChange, Guid> _changes;
    private readonly IRepository<HatcherySource, Guid> _hatcheries;
    private readonly IRepository<ProductionCycle, Guid> _cycles;
    private readonly IRepository<PondBatch, Guid> _batches;
    private readonly IRepository<FryDeliveryShortfall, Guid> _shortfalls;
    private readonly IRepository<FryDeliveryBag, Guid> _bags;
    private readonly IRepository<FryDeliveryPondAllocation, Guid> _allocations;
    private readonly IRepository<Pond, Guid> _ponds;
    private readonly IRepository<PondPreparationRound, Guid> _rounds;
    private readonly ReferenceData.FarmStandardsProvider _standards;

    private readonly IRowLocker _rowLocker;

    public FryDeliveryAppService(IRepository<FryDelivery, Guid> deliveries, IRepository<FryDeliveryStatusChange, Guid> changes,
        IRepository<HatcherySource, Guid> hatcheries, IRepository<ProductionCycle, Guid> cycles, IRepository<PondBatch, Guid> batches,
        IRepository<FryDeliveryShortfall, Guid> shortfalls, IRepository<FryDeliveryPondAllocation, Guid> allocations, IRepository<Pond, Guid> ponds,
        ReferenceData.FarmStandardsProvider standards, IRowLocker rowLocker, IRepository<FryDeliveryBag, Guid> bags,
        IRepository<PondPreparationRound, Guid> rounds)
    {
        _rounds = rounds;
        _bags = bags;
        _rowLocker = rowLocker;
        _shortfalls = shortfalls;
        _allocations = allocations;
        _ponds = ponds;
        _standards = standards;
        _deliveries = deliveries;
        _changes = changes;
        _hatcheries = hatcheries;
        _cycles = cycles;
        _batches = batches;
    }

    private static readonly string[] DeliverySortKeys = { "deliveryDate", "hatcheryName", "fryReceiptNo", "plReceived", "status" };

    /// <summary>
    /// One page of fry deliveries (AC-27). Status is worked out from the delivery's history, so the matching deliveries are
    /// found first and then cut into pages. Sort keys: deliveryDate (default, newest first), hatcheryName, fryReceiptNo, plReceived, status.
    /// </summary>
    public virtual async Task<PagedResultDto<FryDeliveryDto>> GetAll(GetFryDeliveriesInput input)
    {
        var list = await FilteredAsync(input);
        var sort = SortSpec.Parse(input.Sorting, DeliverySortKeys, "deliveryDate", true);
        IOrderedEnumerable<FryDeliveryDto> ordered = sort.Key switch
        {
            "hatcheryName" => sort.Apply(list, d => d.HatcheryName ?? string.Empty),
            "fryReceiptNo" => sort.Apply(list, d => d.FryReceiptNo ?? string.Empty),
            "farmReference" => sort.Apply(list, d => d.FarmReference ?? string.Empty),
            "plReceived" => sort.Apply(list, d => d.PlReceived),
            "status" => sort.Apply(list, d => (int)d.Status),
            _ => sort.Apply(list, d => d.DeliveryDate),
        };
        return ordered.ThenBy(d => d.FryReceiptNo).ToList().ToPage(input);
    }

    /// <summary>Every delivery matching the filter, newest first. For CSV export only; not exposed as an API.</summary>
    internal async Task<List<FryDeliveryDto>> ListAllAsync(GetFryDeliveriesInput input) =>
        (await FilteredAsync(input)).OrderByDescending(d => d.DeliveryDate).ThenBy(d => d.FryReceiptNo).ToList();

    private async Task<List<FryDeliveryDto>> FilteredAsync(GetFryDeliveriesInput input)
    {
        var deliveries = await _deliveries.GetAll().AsNoTracking().Include(d => d.Hatchery)
            .Where(d => !input.HatcheryId.HasValue || d.HatcheryId == input.HatcheryId)
            .OrderByDescending(d => d.DeliveryDate).ThenBy(d => d.FryReceiptNo).ToListAsync();
        var list = await MapAsync(deliveries);
        return list
            .Where(d => SearchText.Matches(input.Search, d.FarmReference, d.FryReceiptNo, d.HatcheryName, d.HatcheryShortCode, d.SfscNo))
            .Where(d => !input.Status.HasValue || d.Status == input.Status)
            .ToList();
    }

    /// <summary>Deliveries per status for the toolbar chips: follows the search and hatchery but not the chosen status.</summary>
    public virtual async Task<List<StatusCountDto>> GetStatusCounts(GetFryDeliveriesInput input)
    {
        input.Status = null;
        return (await FilteredAsync(input)).GroupBy(d => d.Status).Select(g => new StatusCountDto { Status = (int)g.Key, Count = g.Count() }).ToList();
    }

    public virtual async Task<FryDeliveryDetailDto> Get(Guid id)
    {
        var d = await _deliveries.GetAll().AsNoTracking().Include(x => x.Hatchery).FirstOrDefaultAsync(x => x.Id == id)
                ?? throw new UserFriendlyException("Fry delivery not found.");
        var dto = new FryDeliveryDetailDto();
        Copy((await MapAsync(new List<FryDelivery> { d })).Single(), dto);
        var changes = await _changes.GetAll().AsNoTracking().Where(c => c.DeliveryId == id).OrderByDescending(c => c.ChangedAtUtc).ThenByDescending(c => c.CreationTime).ToListAsync();
        var names = await GetUserNamesAsync(changes.Select(c => c.CreatorUserId));
        dto.History = changes.Select(c => new FryDeliveryStatusChangeDto { Status = c.Status, ChangedAtUtc = c.ChangedAtUtc, ChangedBy = NameOf(names, c.CreatorUserId), Note = c.Note }).ToList();
        dto.Shortfalls = await _shortfalls.GetAll().AsNoTracking().Where(s => s.DeliveryId == id).OrderBy(s => s.Reason)
            .Select(s => new ShortfallDto { Reason = s.Reason, Count = s.Count, Note = s.Note }).ToListAsync();
        dto.Bags = await _bags.GetAll().AsNoTracking().Where(b => b.DeliveryId == id).OrderBy(b => b.BagNo)
            .Select(b => new FryDeliveryBagDto { BagNo = b.BagNo, PlCount = b.PlCount }).ToListAsync();
        var finisher = await GetUserNamesAsync(new[] { d.StockingFinishedByUserId });
        dto.StockingFinishedBy = NameOf(finisher, d.StockingFinishedByUserId);
        dto.CanEdit = await IsGrantedAsync(PermissionNames.FryDeliveries_Manage);
        dto.CanUpdateStatus = !dto.IsStocked && !dto.IsStockingFinished && await IsGrantedAsync(PermissionNames.FryDeliveries_UpdateStatus);
        dto.CanFinishStocking = dto.IsStocked && !dto.IsStockingFinished && dto.CanEdit;
        var allocations = await _allocations.GetAll().AsNoTracking().Include(a => a.Pond).ThenInclude(p => p.Prefix).Where(a => a.DeliveryId == id).OrderBy(a => a.Pond.PondCode).ToListAsync();
        if (dto.CycleId.HasValue)
        {
            var batches = await _batches.GetAll().AsNoTracking().Include(b => b.Pond).ThenInclude(p => p.Prefix).Where(b => b.CycleId == dto.CycleId.Value)
                .OrderBy(b => b.StockingDate).ThenBy(b => b.Pond.PondCode).ToListAsync();
            dto.StockedBatches = batches.Select(b => new FryDeliveryStockedBatchDto
            {
                BatchId = b.Id, BatchCode = b.BatchCode, PondId = b.PondId, PondCode = b.Pond.PondCode, PondName = PondNaming.DisplayName(b.Pond.Prefix?.Name, b.Pond.Number),
                StockingDate = b.StockingDate, PlStocked = b.PlCountStocked ?? 0, Status = (int)b.Status,
            }).ToList();
        }

        var planPondIds = allocations.Where(a => a.IsActive).Select(a => a.PondId).ToList();
        var planRounds = await _rounds.GetAll().AsNoTracking().Where(x => planPondIds.Contains(x.PondId) && x.UsedAtUtc == null).ToListAsync();
        dto.PondAllocations = allocations.Select(a => new FryDeliveryPondAllocationDto
        {
            Id = a.Id, PondId = a.PondId, PondCode = a.Pond.PondCode, PondName = PondNaming.DisplayName(a.Pond.Prefix?.Name, a.Pond.Number), PlannedPlCount = a.PlannedPlCount,
            ReleasedAtUtc = a.ReleasedAtUtc, FulfilledAtUtc = a.FulfilledAtUtc, PondBatchId = a.PondBatchId,
            PreparationState = a.IsActive ? PreparationStateOf(planRounds.FirstOrDefault(x => x.PondId == a.PondId)) : null,
        }).ToList();
        return dto;
    }

    /// <summary>
    /// Finish stocking (DEC-63): the Owner records PL not stocked, by reason, so that PL received = Σ stocking counts +
    /// Σ not stocked. Afterwards the delivery cannot be stocked from again.
    /// </summary>
    [AbpAuthorize(PermissionNames.FryDeliveries_Manage)]
    public virtual async Task FinishStocking(FinishStockingInput input)
    {
        var delivery = await _deliveries.GetAsync(input.DeliveryId);
        Production.Concurrency.Check(delivery.RowVersion, input.RowVersion);
        if (delivery.IsStockingFinished)
        {
            throw new UserFriendlyException("Stocking from this delivery is already finished.");
        }

        var cycle = await _cycles.GetAll().AsNoTracking().FirstOrDefaultAsync(c => c.FryDeliveryId == delivery.Id)
                    ?? throw new UserFriendlyException("Nothing has been stocked from this delivery yet. Stock at least one pond first.");
        var lines = input.Shortfalls ?? new List<ShortfallInput>();
        foreach (var line in lines)
        {
            if (!Enum.IsDefined(line.Reason))
            {
                throw new UserFriendlyException("Choose a reason for each count of PL not stocked.");
            }

            if (line.Count <= 0)
            {
                throw new UserFriendlyException("Each count of PL not stocked must be greater than zero.");
            }

            // DEC-259: the PL not stocked need the farm's reason, in its own words.
            if (line.Reason == ShortfallReason.LeftOver && (line.Note?.Trim().Length ?? 0) < 3)
            {
                throw new UserFriendlyException("Say why these PL were not stocked.");
            }
        }

        if (lines.Select(l => l.Reason).Distinct().Count() != lines.Count)
        {
            throw new UserFriendlyException("Enter each reason once.");
        }

        var stocked = await _batches.GetAll().Where(b => b.CycleId == cycle.Id).SumAsync(b => b.PlCountStocked ?? 0);
        var notStocked = lines.Sum(l => l.Count);
        if (stocked + notStocked != delivery.PlReceived)
        {
            throw new UserFriendlyException(
                $"Stocked {stocked:N0} + not stocked {notStocked:N0} = {stocked + notStocked:N0} PL, but {delivery.PlReceived:N0} PL were received. "
                + $"Record {delivery.PlReceived - stocked:N0} PL as not stocked, with the reason.");
        }

        foreach (var line in lines)
        {
            await _shortfalls.InsertAsync(new FryDeliveryShortfall
            {
                DeliveryId = delivery.Id, Reason = line.Reason, Count = line.Count, Note = string.IsNullOrWhiteSpace(line.Note) ? null : line.Note.Trim(),
            });
        }

        // DEC-261: planned ponds not stocked are released, so other deliveries can use them.
        var unstocked = await _allocations.GetAll().Where(a => a.DeliveryId == delivery.Id && a.ReleasedAtUtc == null && a.FulfilledAtUtc == null).ToListAsync();
        foreach (var allocation in unstocked) allocation.ReleasedAtUtc = DateTime.UtcNow;

        // DEC-262: when stocking was finished, which may be earlier than today; never before the last pond was stocked.
        var lastStockedUtc = await _batches.GetAll().Where(b => b.CycleId == cycle.Id).MaxAsync(b => b.StockedAtUtc);
        delivery.StockingFinishedAtUtc = ActionTime.Resolve(input.FinishedAt, lastStockedUtc, await Farm.GetTimeZoneAsync(), "The finished date", "the last stocking");
        delivery.StockingFinishedByUserId = AbpSession.UserId;
    }

    /// <summary>
    /// Received deliveries from an earlier day that are not finished and still have PL that were not stocked, so the Owner can
    /// record the shortfall (dashboard "Finish stocking", DEC-76). Nothing blocks stocking from a delivery, whatever its age.
    /// </summary>
    /// <param name="includeToday">Also today's deliveries: the dashboard's "Fry left to stock" shows fry from the day it
    /// arrives, while Finish stocking (DEC-76) only asks about an earlier day's.</param>
    public virtual async Task<List<OpenDeliveryDto>> GetOpenWithPlLeft(bool includeToday = false)
    {
        var today = await Farm.GetTodayAsync();
        var deliveries = await _deliveries.GetAll().AsNoTracking().Include(d => d.Hatchery)
            .Where(d => d.StockingFinishedAtUtc == null && (d.DeliveryDate < today || (includeToday && d.DeliveryDate == today)))
            .OrderBy(d => d.DeliveryDate).ToListAsync();
        var mapped = await MapAsync(deliveries);
        return mapped.Where(d => (d.IsStocked || d.Status == FryDeliveryStatus.Received) && d.PlStocked < d.PlReceived).Select(d => new OpenDeliveryDto
        {
            Id = d.Id, FryReceiptNo = d.FryReceiptNo, FarmReference = d.FarmReference, HatcheryName = d.HatcheryName, HatcheryShortCode = d.HatcheryShortCode,
            DeliveryDate = d.DeliveryDate, ReceivedAtUtc = d.ReceivedAtUtc, PlReceived = d.PlReceived ?? 0, PlStocked = d.PlStocked, CycleId = d.CycleId, CycleCode = d.CycleCode,
        }).ToList();
    }

    [AbpAuthorize(PermissionNames.FryDeliveries_Manage)]
    public virtual async Task<List<FryDeliveryPondOptionDto>> GetPondAllocationOptions()
    {
        var ponds = await _ponds.GetAll().AsNoTracking().Include(p => p.Prefix).Where(p => !p.IsArchived).OrderBy(p => p.PondCode).ToListAsync();
        var open = await _batches.GetAll().AsNoTracking().Where(b => b.Status != BatchStatus.Closed).Select(b => b.PondId).ToListAsync();
        var reserved = await _allocations.GetAll().AsNoTracking().Where(a => a.ReleasedAtUtc == null && a.FulfilledAtUtc == null).Select(a => new { a.PondId, a.DeliveryId }).ToListAsync();
        var deliveryIds = reserved.Select(x => x.DeliveryId).Distinct().ToList();
        var deliveries = await _deliveries.GetAll().AsNoTracking().Where(d => deliveryIds.Contains(d.Id)).Select(d => new { d.Id, d.FryReceiptNo }).ToListAsync();
        // DEC-261: only ponds whose preparation has started (or is finished) can be planned.
        var rounds = await _rounds.GetAll().AsNoTracking().Where(x => x.UsedAtUtc == null).ToListAsync();
        return ponds.Where(p => p.ManualStatus == PondManualStatus.Active && !open.Contains(p.Id) && rounds.Any(x => x.PondId == p.Id)).Select(p =>
        {
            var reservation = reserved.FirstOrDefault(x => x.PondId == p.Id);
            return new FryDeliveryPondOptionDto
            {
                Id = p.Id, PondCode = p.PondCode, Name = PondNaming.DisplayName(p.Prefix?.Name, p.Number), IsReserved = reservation != null,
                ReservedByDelivery = reservation == null ? null : deliveries.FirstOrDefault(d => d.Id == reservation.DeliveryId)?.FryReceiptNo ?? "an order",
                ReservedByDeliveryId = reservation?.DeliveryId,
                PreparationState = PreparationStateOf(rounds.FirstOrDefault(x => x.PondId == p.Id)),
            };
        }).ToList();
    }

    private static string PreparationStateOf(PondPreparationRound round) => round == null ? "Not being prepared" : round.IsPrepared ? "Prepared" : "Being prepared";

    /// <summary>
    /// DEC-261: changes a delivery's planned ponds until stocking from it is finished. Ponds already stocked keep their
    /// plan; the rest is replaced. The planned total may not exceed PL ordered (an order) or the PL left to stock.
    /// </summary>
    [AbpAuthorize(PermissionNames.FryDeliveries_Manage)]
    public virtual async Task UpdatePondPlan(UpdatePondPlanInput input)
    {
        var delivery = await _deliveries.GetAsync(input.DeliveryId);
        if (delivery.IsStockingFinished)
        {
            throw new UserFriendlyException("Stocking from this delivery is finished, so its plan can no longer change.");
        }

        var status = await CurrentStatusAsync(delivery.Id);
        if (status is not (FryDeliveryStatus.Ordered or FryDeliveryStatus.Received))
        {
            throw new UserFriendlyException("Only an order or a received delivery can have planned ponds.");
        }

        long cap;
        string capLabel;
        if (status == FryDeliveryStatus.Ordered)
        {
            cap = delivery.PlOrdered ?? 0;
            capLabel = $"the {cap:N0} PL ordered";
        }
        else
        {
            var cycle = await _cycles.GetAll().AsNoTracking().FirstOrDefaultAsync(c => c.FryDeliveryId == delivery.Id);
            var stocked = cycle == null ? 0 : await _batches.GetAll().Where(b => b.CycleId == cycle.Id).SumAsync(b => b.PlCountStocked ?? 0);
            var notStocked = await _shortfalls.GetAll().Where(x => x.DeliveryId == delivery.Id).SumAsync(x => (long?)x.Count) ?? 0;
            cap = (delivery.PlReceived ?? 0) - stocked - notStocked;
            capLabel = $"the {cap:N0} PL left to stock";
        }

        await SaveAllocationsAsync(delivery.Id, input.PondAllocations, cap, capLabel);
    }

    /// <summary>
    /// Orders not yet received (DEC-185), soonest first: those due within <paramref name="days"/> days, and any whose
    /// expected date has passed (overdue: the fry did not come, or arrived and were not received in the app).
    /// </summary>
    internal async Task<List<ExpectedDeliveryDto>> GetExpectedAsync(int days)
    {
        var today = await Farm.GetTodayAsync();
        var horizon = today.AddDays(days);
        var orders = await _deliveries.GetAll().AsNoTracking().Include(d => d.Hatchery)
            .Where(d => d.ReceivedAtUtc == null && d.DeliveryDate <= horizon).OrderBy(d => d.DeliveryDate).ToListAsync();
        var mapped = await MapAsync(orders);
        var open = mapped.Where(d => d.Status == FryDeliveryStatus.Ordered).ToList();
        var ids = open.Select(d => d.Id).ToList();
        var ponds = await (from a in _allocations.GetAll().AsNoTracking()
                           join p in _ponds.GetAll().AsNoTracking() on a.PondId equals p.Id
                           where ids.Contains(a.DeliveryId) && a.ReleasedAtUtc == null
                           select new { a.DeliveryId, p.PondCode }).ToListAsync();
        return open.Select(d => new ExpectedDeliveryDto
        {
            Id = d.Id, HatcheryName = d.HatcheryName, DeliveryDate = d.DeliveryDate, PlOrdered = d.PlOrdered, PlAgeDays = d.PlAgeDays,
            PondCodes = ponds.Where(x => x.DeliveryId == d.Id).Select(x => x.PondCode).OrderBy(c => c).ToList(),
            IsOverdue = d.DeliveryDate < today,
        }).ToList();
    }

    [AbpAuthorize(PermissionNames.FryDeliveries_Manage)]
    public virtual async Task<SaveFryDeliveryResult> Create(FryDeliveryEditDto input)
    {
        var hatchery = await _hatcheries.FirstOrDefaultAsync(h => h.Id == input.HatcheryId) ?? throw new UserFriendlyException("Choose a hatchery.");
        // DEC-131, DEC-180: logged at the gate (Received, with the count) or as an order (Ordered, with the PL ordered).
        if (input.InitialStatus is not (FryDeliveryStatus.Received or FryDeliveryStatus.Ordered))
        {
            throw new UserFriendlyException("Record fry that have arrived, or an order that is not here yet.");
        }

        var arrived = input.InitialStatus == FryDeliveryStatus.Received;
        var zone = await Farm.GetTimeZoneAsync();
        DateTime? receivedAtUtc = null;
        if (arrived)
        {
            input.PlReceived = WorkOutCount(input, input.PlReceived);
            if (!input.PlReceived.HasValue)
            {
                throw new UserFriendlyException("Enter the PL counted at the farm.");
            }

            // Without an arrival time (an entry copied from a paper sheet), the delivery date stands: now if it is today,
            // else the start of that day.
            var today = await Farm.GetTodayAsync();
            if (!input.ReceivedAt.HasValue && input.DeliveryDate > today)
            {
                throw new UserFriendlyException("The fry have arrived, so the delivery date cannot be in the future.");
            }

            receivedAtUtc = input.ReceivedAt.HasValue ? FarmClock.ToUtc(input.ReceivedAt.Value)
                : input.DeliveryDate == today || input.DeliveryDate == default ? DateTime.UtcNow
                : FarmClock.StartOfDayUtc(input.DeliveryDate, zone);
            if (receivedAtUtc > DateTime.UtcNow.AddMinutes(5))
            {
                throw new UserFriendlyException("The time the fry arrived cannot be in the future.");
            }

            input.DeliveryDate = FarmClock.LocalDate(receivedAtUtc.Value, zone);
        }
        else
        {
            if (!input.PlOrdered.HasValue)
            {
                throw new UserFriendlyException("Enter the PL ordered (pcs). The farm's count is entered when the fry arrive.");
            }

            // DEC-187: an order is for fry still to come. A date already past means they came: record them as received.
            if (input.DeliveryDate < await Farm.GetTodayAsync())
            {
                throw new UserFriendlyException("The expected date has passed. If the fry already came, record them as received; otherwise enter the new expected date.");
            }

            input.PlReceived = null;
        }

        await ValidateAsync(input, null, arrived);
        var delivery = new FryDelivery { HatcheryId = hatchery.Id, ReceivedAtUtc = receivedAtUtc };
        Apply(delivery, input);
        if (arrived) delivery.FarmReference = await NewReferenceAsync(hatchery.ShortCode, delivery.DeliveryDate, null);
        var id = await _deliveries.InsertAndGetIdAsync(delivery);
        await _changes.InsertAsync(new FryDeliveryStatusChange
        {
            DeliveryId = id, Status = input.InitialStatus, ChangedAtUtc = receivedAtUtc ?? DateTime.UtcNow, Note = arrived ? "Recorded at arrival" : "Order recorded",
        });
        if (arrived) await SaveBagsAsync(delivery, input);
        else await SaveAllocationsAsync(id, input.PondAllocations, input.PlOrdered);
        return new SaveFryDeliveryResult { Id = id, Warnings = await WarningsAsync(input) };
    }

    /// <summary>Owner edits delivery details. Once a cycle uses it, PL received cannot drop below what was stocked and the hatchery is fixed.</summary>
    [AbpAuthorize(PermissionNames.FryDeliveries_Manage)]
    public virtual async Task<SaveFryDeliveryResult> Update(FryDeliveryEditDto input)
    {
        var delivery = await _deliveries.GetAsync(input.Id);
        Production.Concurrency.Check(delivery.RowVersion, input.RowVersion);
        var cycle = await _cycles.GetAll().AsNoTracking().FirstOrDefaultAsync(c => c.FryDeliveryId == delivery.Id);
        if (input.HatcheryId != delivery.HatcheryId)
        {
            if (cycle != null)
            {
                throw new UserFriendlyException("The hatchery cannot change once a production cycle uses this delivery.");
            }

            var hatchery = await _hatcheries.FirstOrDefaultAsync(h => h.Id == input.HatcheryId) ?? throw new UserFriendlyException("Choose a hatchery.");
            delivery.HatcheryId = hatchery.Id;
        }

        // DEC-131: the count belongs to fry that have arrived. An order keeps none; a received delivery must keep one.
        var currentStatus = await CurrentStatusAsync(delivery.Id);
        var arrived = currentStatus == FryDeliveryStatus.Received || cycle != null;
        if (!arrived)
        {
            input.PlReceived = null;
            // DEC-187: moving an order's expected date only goes forward from today; an overdue order may keep its date.
            if (input.DeliveryDate != delivery.DeliveryDate && input.DeliveryDate < await Farm.GetTodayAsync())
            {
                throw new UserFriendlyException("The new expected date cannot be in the past. Enter today or a later day.");
            }
        }
        else
        {
            input.PlReceived = WorkOutCount(input, input.PlReceived);
            if (!input.PlReceived.HasValue)
            {
                throw new UserFriendlyException("Enter the PL counted at the farm.");
            }

            if (input.DeliveryDate > await Farm.GetTodayAsync())
            {
                throw new UserFriendlyException("The fry have arrived, so the delivery date cannot be in the future.");
            }
        }

        if (cycle != null)
        {
            var stocked = await _batches.GetAll().Where(b => b.CycleId == cycle.Id).SumAsync(b => b.PlCountStocked ?? 0);
            if (input.PlReceived < stocked)
            {
                throw new UserFriendlyException($"PL received cannot be less than the {stocked:N0} PL already stocked from this delivery.");
            }
        }

        if (delivery.IsStockingFinished && input.PlReceived != delivery.PlReceived)
        {
            throw new UserFriendlyException("PL received cannot change after Finish stocking; the delivery's counts already add up.");
        }

        await ValidateAsync(input, delivery.Id, arrived);
        var hatcheryBefore = delivery.HatcheryId;
        var dateBefore = delivery.DeliveryDate;
        Apply(delivery, input);
        if (arrived) await SaveBagsAsync(delivery, input);
        // DEC-265: the farm reference follows the hatchery and the arrival date when either is corrected.
        if (arrived && (delivery.FarmReference == null || delivery.HatcheryId != hatcheryBefore || delivery.DeliveryDate != dateBefore))
        {
            var code = (await _hatcheries.GetAsync(delivery.HatcheryId)).ShortCode;
            delivery.FarmReference = await NewReferenceAsync(code, delivery.DeliveryDate, delivery.Id);
        }
        if (!arrived && currentStatus == FryDeliveryStatus.Ordered)
        {
            if (input.PondAllocations != null) await SaveAllocationsAsync(delivery.Id, input.PondAllocations, input.PlOrdered);
            else
            {
                var plannedTotal = await _allocations.GetAll().Where(a => a.DeliveryId == delivery.Id && a.ReleasedAtUtc == null && a.FulfilledAtUtc == null).SumAsync(a => (long?)a.PlannedPlCount) ?? 0;
                if (plannedTotal > (input.PlOrdered ?? 0)) throw new UserFriendlyException("PL ordered cannot be less than the total planned pond allocation.");
            }
        }
        return new SaveFryDeliveryResult { Id = delivery.Id, Warnings = await WarningsAsync(input) };
    }

    /// <summary>
    /// Moves a delivery one step (DEC-131, DEC-180): Cancelled (an order that never shipped) or Rejected (fry refused at
    /// arrival). Only the next steps of FryDeliveryFlow are allowed; Cancelled and Rejected need a reason. Arrival goes
    /// through Receive, which takes the count. Not allowed once a cycle uses the delivery.
    /// </summary>
    [AbpAuthorize(PermissionNames.FryDeliveries_UpdateStatus)]
    public virtual async Task UpdateStatus(UpdateFryDeliveryStatusInput input)
    {
        var delivery = await _deliveries.GetAsync(input.DeliveryId);
        var (current, lastAt) = await NextStepCheckAsync(delivery.Id, input.Status);
        if (input.Status == FryDeliveryStatus.Received)
        {
            throw new UserFriendlyException("Use Receive fry: the count is entered when the fry arrive.");
        }

        var note = string.IsNullOrWhiteSpace(input.Note) ? null : input.Note.Trim();
        if (FryDeliveryFlow.IsEnded(input.Status) && (note == null || note.Length < 3))
        {
            throw new UserFriendlyException(input.Status == FryDeliveryStatus.Cancelled ? "Say why the order was cancelled." : "Say why the fry were rejected.");
        }

        var changedAt = await StepTimeAsync(input.ChangedAt, lastAt);
        await _changes.InsertAsync(new FryDeliveryStatusChange { DeliveryId = delivery.Id, Status = input.Status, ChangedAtUtc = changedAt, Note = note });
        if (FryDeliveryFlow.IsEnded(input.Status))
        {
            var active = await _allocations.GetAll().Where(a => a.DeliveryId == delivery.Id && a.ReleasedAtUtc == null && a.FulfilledAtUtc == null).OrderBy(a => a.PondId).ToListAsync();
            foreach (var allocation in active) await _rowLocker.LockAsync(RowLockTarget.Pond, allocation.PondId);
            foreach (var allocation in active) allocation.ReleasedAtUtc = changedAt;
        }
    }

    /// <summary>
    /// The fry arrived (DEC-131): records when, the farm's count, and the papers and trip details that came with them. The
    /// delivery date becomes the arrival's farm date. Only an Ordered delivery can be received.
    /// </summary>
    [AbpAuthorize(PermissionNames.FryDeliveries_UpdateStatus)]
    public virtual async Task Receive(ReceiveFryInput input)
    {
        var delivery = await _deliveries.GetAsync(input.DeliveryId);
        var (_, lastAt) = await NextStepCheckAsync(delivery.Id, FryDeliveryStatus.Received);
        var receivedAtUtc = await StepTimeAsync(input.ReceivedAt, lastAt);
        var receiptNo = string.IsNullOrWhiteSpace(input.FryReceiptNo)
            ? delivery.FryReceiptNo
            : input.FryReceiptNo;
        delivery.FryReceiptNo = await ValidateReceiptNoAsync(delivery.HatcheryId, receiptNo, delivery.Id, true);

        var zone = await Farm.GetTimeZoneAsync();
        delivery.PlReceived = WorkOutCount(input, input.PlReceived) ?? throw new UserFriendlyException("Enter the PL counted at the farm.");
        await SaveBagsAsync(delivery, input);
        if (input.CostPhp.HasValue)
        {
            delivery.CostPhp = input.CostPhp;
        }
        delivery.ReceivedAtUtc = receivedAtUtc;
        delivery.DeliveryDate = FarmClock.LocalDate(receivedAtUtc, zone);
        delivery.FarmReference = await NewReferenceAsync((await _hatcheries.GetAsync(delivery.HatcheryId)).ShortCode, delivery.DeliveryDate, delivery.Id);
        delivery.PlAgeDays = input.PlAgeDays ?? delivery.PlAgeDays;
        delivery.SfscNo = Keep(input.SfscNo, delivery.SfscNo);
        await _changes.InsertAsync(new FryDeliveryStatusChange
        {
            DeliveryId = delivery.Id, Status = FryDeliveryStatus.Received, ChangedAtUtc = receivedAtUtc,
            Note = string.IsNullOrWhiteSpace(input.Note) ? null : input.Note.Trim(),
        });

        static string Keep(string typed, string current) => string.IsNullOrWhiteSpace(typed) ? current : typed.Trim();
    }

    /// <summary>
    /// The Owner takes back the latest step, with a reason (DEC-131), e.g. a delivery marked Received by mistake. The step
    /// stays in the audit trail with the reason; undoing Received clears the count and arrival time. Not once stocked.
    /// </summary>
    [AbpAuthorize(PermissionNames.FryDeliveries_Manage)]
    public virtual async Task UndoLastStep(UndoDeliveryStepInput input)
    {
        var delivery = await _deliveries.GetAsync(input.DeliveryId);
        await _rowLocker.LockAsync(RowLockTarget.FryDelivery, delivery.Id);
        if (await _cycles.GetAll().AnyAsync(c => c.FryDeliveryId == delivery.Id))
        {
            throw new UserFriendlyException("This delivery is already stocked into a production cycle; its steps can no longer change.");
        }

        var reason = input.Reason?.Trim();
        if (string.IsNullOrEmpty(reason) || reason.Length < 3)
        {
            throw new UserFriendlyException("Say why you are undoing it.");
        }

        var steps = await _changes.GetAll().Where(c => c.DeliveryId == delivery.Id).OrderByDescending(c => c.ChangedAtUtc).ThenByDescending(c => c.CreationTime).ToListAsync();
        if (steps.Count < 2)
        {
            throw new UserFriendlyException("This is the delivery's first step; edit or delete the delivery instead.");
        }

        var last = steps[0];
        if (FryDeliveryFlow.IsEnded(last.Status))
        {
            var released = await _allocations.GetAll().Where(a => a.DeliveryId == delivery.Id && a.ReleasedAtUtc != null && a.FulfilledAtUtc == null).OrderBy(a => a.PondId).ToListAsync();
            foreach (var allocation in released)
            {
                await _rowLocker.LockAsync(RowLockTarget.Pond, allocation.PondId);
                if (await _allocations.GetAll().AnyAsync(a => a.PondId == allocation.PondId && a.DeliveryId != delivery.Id && a.ReleasedAtUtc == null && a.FulfilledAtUtc == null))
                    throw new UserFriendlyException($"Pond {allocation.PondId} has since been reserved by another delivery; this step cannot be undone.");
            }
            foreach (var allocation in released) allocation.ReleasedAtUtc = null;
        }
        var note = $"Undone: {reason}";
        last.Note = string.IsNullOrEmpty(last.Note) ? note : $"{last.Note} · {note}";
        if (last.Note.Length > FryDeliveryStatusChange.MaxNoteLength)
        {
            last.Note = last.Note[..FryDeliveryStatusChange.MaxNoteLength];
        }

        await CurrentUnitOfWork.SaveChangesAsync();
        await _changes.DeleteAsync(last);
        if (last.Status == FryDeliveryStatus.Received)
        {
            delivery.PlReceived = null;
            delivery.ReceivedAtUtc = null;
            delivery.FarmReference = null;
            await ClearBagsAsync(delivery);
        }
    }

    /// <summary>
    /// DEC-265: the first free farm reference for fry from the hatchery arriving that day: "SNA-260913", then "SNA-260913-2".
    /// The delivery's own reference is free for it, so a correction that keeps the day keeps the reference.
    /// </summary>
    private async Task<string> NewReferenceAsync(string hatcheryCode, DateOnly arrived, Guid? deliveryId)
    {
        var root = FryReference.For(hatcheryCode, arrived);
        var taken = await _deliveries.GetAll().AsNoTracking()
            .Where(d => d.FarmReference != null && d.FarmReference.StartsWith(root) && (deliveryId == null || d.Id != deliveryId))
            .Select(d => d.FarmReference).ToListAsync();
        var n = 1;
        while (taken.Contains(FryReference.For(hatcheryCode, arrived, n)))
        {
            n++;
        }

        return FryReference.For(hatcheryCode, arrived, n);
    }

    /// <summary>The delivery's current step and its time, after checking that <paramref name="next"/> may follow it.</summary>
    private async Task<(FryDeliveryStatus Current, DateTime LastAt)> NextStepCheckAsync(Guid deliveryId, FryDeliveryStatus next)
    {
        // Two people pressing the same step at once run one after the other: the second then sees the first's step (DEC-133).
        await _rowLocker.LockAsync(RowLockTarget.FryDelivery, deliveryId);
        if (!Enum.IsDefined(next))
        {
            throw new UserFriendlyException("Choose the next step.");
        }

        if (await _cycles.GetAll().AnyAsync(c => c.FryDeliveryId == deliveryId))
        {
            throw new UserFriendlyException("This delivery is already stocked into a production cycle; its status can no longer change.");
        }

        var last = await _changes.GetAll().Where(c => c.DeliveryId == deliveryId).OrderByDescending(c => c.ChangedAtUtc).ThenByDescending(c => c.CreationTime)
            .Select(c => new { c.Status, c.ChangedAtUtc }).FirstOrDefaultAsync();
        var current = last?.Status ?? FryDeliveryStatus.Ordered;
        if (!FryDeliveryFlow.Next(current).Contains(next))
        {
            throw new UserFriendlyException(FryDeliveryFlow.IsEnded(current)
                ? $"The delivery is {Label(current)}; it takes no further steps."
                : $"A delivery that is {Label(current)} cannot become {Label(next)}.");
        }

        return (current, last?.ChangedAtUtc ?? DateTime.MinValue);
    }

    /// <summary>When a step happened: now by default, never in the future and never before the step it follows.</summary>
    private static Task<DateTime> StepTimeAsync(DateTime? typed, DateTime previousUtc)
    {
        var at = typed.HasValue ? FarmClock.ToUtc(typed.Value) : DateTime.UtcNow;
        if (at > DateTime.UtcNow.AddMinutes(5))
        {
            throw new UserFriendlyException("The time cannot be in the future.");
        }

        if (at < previousUtc)
        {
            throw new UserFriendlyException("The time cannot be before the delivery's previous step.");
        }

        return Task.FromResult(at);
    }

    public static string Label(FryDeliveryStatus status) => status.ToString();

    internal async Task<FryDeliveryStatus?> CurrentStatusAsync(Guid deliveryId) =>
        await _changes.GetAll().Where(c => c.DeliveryId == deliveryId)
            .OrderByDescending(c => c.ChangedAtUtc).ThenByDescending(c => c.CreationTime)
            .Select(c => (FryDeliveryStatus?)c.Status).FirstOrDefaultAsync();

    private async Task SaveAllocationsAsync(Guid deliveryId, List<FryDeliveryPondAllocationInput> input, long? plOrdered, string capLabel = null)
    {
        var requested = input ?? new List<FryDeliveryPondAllocationInput>();
        if (requested.Any(x => x == null || x.PondId == Guid.Empty || x.PlannedPlCount <= 0 || x.PlannedPlCount > FryDelivery.MaxPl))
            throw new UserFriendlyException("Choose a destination pond and enter a planned PL count greater than zero.");
        if (requested.Select(x => x.PondId).Distinct().Count() != requested.Count) throw new UserFriendlyException("Choose each destination pond only once.");
        if (requested.Sum(x => x.PlannedPlCount) > (plOrdered ?? 0)) throw new UserFriendlyException($"The planned PL add up to {requested.Sum(x => x.PlannedPlCount):N0}, more than {capLabel ?? "the PL ordered"}.");
        var existing = await _allocations.GetAll().Where(a => a.DeliveryId == deliveryId && a.ReleasedAtUtc == null && a.FulfilledAtUtc == null).ToListAsync();
        var pondIds = existing.Select(a => a.PondId).Concat(requested.Select(x => x.PondId)).Distinct().OrderBy(x => x).ToList();
        foreach (var pondId in pondIds) await _rowLocker.LockAsync(RowLockTarget.Pond, pondId);
        var requestedIds = requested.Select(x => x.PondId).ToList();
        if (await _allocations.GetAll().AnyAsync(a => requestedIds.Contains(a.PondId) && a.DeliveryId != deliveryId && a.ReleasedAtUtc == null && a.FulfilledAtUtc == null))
            throw new UserFriendlyException("One or more selected ponds are already reserved for another fry delivery.");
        var ponds = await _ponds.GetAll().Where(p => requestedIds.Contains(p.Id)).ToListAsync();
        if (ponds.Count != requested.Count) throw new UserFriendlyException("One or more selected ponds could not be found.");
        foreach (var pond in ponds)
            if (pond.IsArchived || pond.ManualStatus != PondManualStatus.Active || await _batches.GetAll().AnyAsync(b => b.PondId == pond.Id && b.Status != BatchStatus.Closed))
                throw new UserFriendlyException($"Pond {pond.PondCode} cannot be planned: it must be in use and empty.");
        // DEC-261: a pond is planned once its preparation has started; stocking still needs it prepared.
        var preparing = await _rounds.GetAll().Where(x => requestedIds.Contains(x.PondId) && x.UsedAtUtc == null).Select(x => x.PondId).ToListAsync();
        var unprepared = ponds.Where(p => !preparing.Contains(p.Id) && !existing.Any(a => a.PondId == p.Id)).Select(p => p.PondCode).OrderBy(c => c).ToList();
        if (unprepared.Count > 0)
            throw new UserFriendlyException($"Start preparing {string.Join(", ", unprepared)} before planning fry for it.");
        foreach (var old in existing.Where(a => !requestedIds.Contains(a.PondId))) old.ReleasedAtUtc = DateTime.UtcNow;
        foreach (var item in requested)
        {
            var old = existing.FirstOrDefault(a => a.PondId == item.PondId);
            if (old != null) old.PlannedPlCount = item.PlannedPlCount;
            else await _allocations.InsertAsync(new FryDeliveryPondAllocation { DeliveryId = deliveryId, PondId = item.PondId, PlannedPlCount = item.PlannedPlCount });
        }
    }

    private async Task ValidateAsync(FryDeliveryEditDto input, Guid? exceptId, bool requireBatchNumber)
    {
        await ValidateReceiptNoAsync(input.HatcheryId, input.FryReceiptNo, exceptId, requireBatchNumber);

        if (input.DeliveryDate > (await Farm.GetTodayAsync()).AddDays(60))
        {
            throw new UserFriendlyException("The delivery date is too far in the future.");
        }

    }

    private async Task<string> ValidateReceiptNoAsync(Guid hatcheryId, string receiptNo, Guid? exceptId, bool required)
    {
        var number = string.IsNullOrWhiteSpace(receiptNo) ? null : receiptNo.Trim();
        if (number == null)
        {
            if (required) throw new UserFriendlyException("Enter the receipt number from the hatchery's delivery receipt when the fry arrive.");
            return null;
        }

        if (await _deliveries.GetAll().AnyAsync(d => d.HatcheryId == hatcheryId && d.FryReceiptNo == number && d.Id != exceptId))
            throw new UserFriendlyException($"Receipt number '{number}' is already recorded for this hatchery. Check the number on the receipt.");

        return number;
    }

    private async Task<List<WarningDto>> WarningsAsync(FryDeliveryEditDto input)
    {
        var list = new List<WarningDto>();
        var min = await _standards.GetAsync(ReferenceData.FarmThresholds.PlAgeMin);
        var max = await _standards.GetAsync(ReferenceData.FarmThresholds.PlAgeMax);
        if (input.PlAgeDays.HasValue && (input.PlAgeDays < min || input.PlAgeDays > max))
        {
            list.Add(new WarningDto { Kind = "PlAge", Message = $"PL{input.PlAgeDays} is outside the farm's PL{min:0}–PL{max:0} range for stocking (Farm Standards)." });
        }

        return list;
    }

    private static void Apply(FryDelivery d, FryDeliveryEditDto input)
    {
        if (!string.IsNullOrWhiteSpace(input.FryReceiptNo))
        {
            d.FryReceiptNo = input.FryReceiptNo.Trim();
        }
        d.DeliveryDate = input.DeliveryDate;
        d.PlAgeDays = input.PlAgeDays;
        d.PlReceived = input.PlReceived;
        d.PlOrdered = input.PlOrdered;
        d.CostPhp = input.CostPhp;
        d.Notes = string.IsNullOrWhiteSpace(input.Notes) ? null : input.Notes.Trim();
        d.SfscNo = string.IsNullOrWhiteSpace(input.SfscNo) ? null : input.SfscNo.Trim();
    }

    private async Task<List<FryDeliveryDto>> MapAsync(List<FryDelivery> deliveries)
    {
        var ids = deliveries.Select(d => d.Id).ToList();
        var changes = await _changes.GetAll().AsNoTracking().Where(c => ids.Contains(c.DeliveryId))
            .Select(c => new { c.DeliveryId, c.Status, c.ChangedAtUtc, c.CreationTime }).ToListAsync();
        var cycles = await _cycles.GetAll().AsNoTracking().Where(c => ids.Contains(c.FryDeliveryId))
            .Select(c => new { c.Id, c.FryDeliveryId, c.CycleCode }).ToListAsync();
        var cycleIds = cycles.Select(c => c.Id).ToList();
        var stocked = await _batches.GetAll().Where(b => cycleIds.Contains(b.CycleId))
            .GroupBy(b => b.CycleId).Select(g => new { CycleId = g.Key, Pl = g.Sum(b => b.PlCountStocked ?? 0) }).ToListAsync();
        var shortfalls = await _shortfalls.GetAll().Where(s => ids.Contains(s.DeliveryId))
            .GroupBy(s => s.DeliveryId).Select(g => new { DeliveryId = g.Key, Pl = g.Sum(s => s.Count) }).ToListAsync();
        return deliveries.Select(d =>
        {
            var latest = changes.Where(c => c.DeliveryId == d.Id).OrderByDescending(c => c.ChangedAtUtc).ThenByDescending(c => c.CreationTime).FirstOrDefault();
            var cycle = cycles.FirstOrDefault(c => c.FryDeliveryId == d.Id);
            var pl = cycle == null ? 0 : stocked.FirstOrDefault(s => s.CycleId == cycle.Id)?.Pl ?? 0;
            return new FryDeliveryDto
            {
                Id = d.Id, HatcheryId = d.HatcheryId, HatcheryName = d.Hatchery?.Name, HatcheryShortCode = d.Hatchery?.ShortCode,
                FryReceiptNo = d.FryReceiptNo, FarmReference = d.FarmReference, DeliveryDate = d.DeliveryDate, PlAgeDays = d.PlAgeDays, PlReceived = d.PlReceived, PlOrdered = d.PlOrdered,
                ReceivedAtUtc = d.ReceivedAtUtc,
                CostPhp = d.CostPhp, Notes = d.Notes, Status = latest?.Status ?? FryDeliveryStatus.Ordered, StatusChangedAtUtc = latest?.ChangedAtUtc ?? d.CreationTime,
                SfscNo = d.SfscNo, CountMethod = d.CountMethod, BagCount = d.BagCount,

                IsStockingFinished = d.IsStockingFinished, StockingFinishedAtUtc = d.StockingFinishedAtUtc,
                PlNotStocked = shortfalls.FirstOrDefault(s => s.DeliveryId == d.Id)?.Pl ?? 0,
                IsStocked = cycle != null, CycleId = cycle?.Id, CycleCode = cycle?.CycleCode, PlStocked = pl,
                PlLeft = (d.PlReceived ?? 0) - pl - (shortfalls.FirstOrDefault(s => s.DeliveryId == d.Id)?.Pl ?? 0),
                RowVersion = Production.Concurrency.Encode(d.RowVersion),
            };
        }).ToList();
    }

    /// <summary>
    /// PL counted from the way the fry were counted (DEC-256). Total, or no method (an older client): as typed. Per bag:
    /// the sum of the bags, which must be numbered 1 to the bags received, once each.
    /// </summary>
    internal static long? WorkOutCount(IFryCountInput input, long? typed)
    {
        switch (input.CountMethod)
        {
            case null:
            case FryCountMethod.Total:
                return typed;
            case FryCountMethod.PerBag:
                var bags = input.Bags ?? new List<FryBagInput>();
                if (bags.Count == 0)
                {
                    throw new UserFriendlyException("Enter the bags received and the PL counted in each bag.");
                }

                if (bags.Count > FryBags.Max)
                {
                    throw new UserFriendlyException($"A delivery can have up to {FryBags.Max:N0} bags.");
                }

                input.BagCount ??= bags.Count;
                if (bags.Count != input.BagCount)
                {
                    throw new UserFriendlyException($"{input.BagCount} bags were received but {bags.Count} have a count. Enter the PL in each bag.");
                }

                if (!bags.Select(b => b.BagNo).OrderBy(n => n).SequenceEqual(Enumerable.Range(1, bags.Count)))
                {
                    throw new UserFriendlyException("The bags must be numbered 1 to the bags received, once each.");
                }

                if (bags.Any(b => b.PlCount < 1 || b.PlCount > FryDelivery.MaxPl))
                {
                    throw new UserFriendlyException("Enter the PL in each bag, from 1 to 10,000,000.");
                }

                return Within(bags.Sum(b => b.PlCount));
            default:
                throw new UserFriendlyException("Choose how the fry were counted.");
        }

        static long Within(long pl) => pl <= FryDelivery.MaxPl ? pl
            : throw new UserFriendlyException("PL counted comes to more than 10,000,000. Check the bags.");
    }

    /// <summary>Keeps the way the fry were counted and each bag (DEC-256). No method leaves them as they were.</summary>
    private async Task SaveBagsAsync(FryDelivery delivery, IFryCountInput input)
    {
        if (!input.CountMethod.HasValue)
        {
            return;
        }

        await ClearBagsAsync(delivery);
        delivery.CountMethod = input.CountMethod.Value;
        delivery.BagCount = input.BagCount;
        if (input.CountMethod == FryCountMethod.PerBag && input.Bags?.Count > 0)
        {
            foreach (var b in input.Bags.OrderBy(b => b.BagNo))
            {
                await _bags.InsertAsync(new FryDeliveryBag { DeliveryId = delivery.Id, BagNo = b.BagNo, PlCount = b.PlCount });
            }
        }
    }

    private async Task ClearBagsAsync(FryDelivery delivery)
    {
        delivery.CountMethod = FryCountMethod.Total;
        delivery.BagCount = null;
        await _bags.DeleteAsync(b => b.DeliveryId == delivery.Id);
    }

    private static void Copy(FryDeliveryDto from, FryDeliveryDto to)
    {
        foreach (var p in typeof(FryDeliveryDto).GetProperties())
        {
            p.SetValue(to, p.GetValue(from));
        }
    }
}
