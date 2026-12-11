using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Domain;
using Capstone.Production;
using Capstone.Resources;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Ponds;

public class PondEditDto
{
    public Guid Id { get; set; }

    /// <summary>Create only: an explicit pond name prefix. Left empty, the construction type decides it (Earthen Pond, Concrete Pond, HDPE-lined Pond). Fixed after creation.</summary>
    public Guid? PrefixId { get; set; }

    /// <summary>Create only: number within the prefix; left empty, the next free number is used. Fixed after creation.</summary>
    [Range(1, Pond.MaxNumber)]
    public int? Number { get; set; }

    /// <summary>Length and width in metres. When both are given the area is length times width, worked out here, whatever AreaM2 says.</summary>
    [Range(0.01, 100000)]
    public decimal? LengthM { get; set; }

    [Range(0.01, 100000)]
    public decimal? WidthM { get; set; }

    [Range(0.01, 100000000)]
    public decimal AreaM2 { get; set; }

    [Range(0.01, 100)]
    public decimal MaxDepthM { get; set; }

    public PondConstructionType ConstructionType { get; set; } = PondConstructionType.Earthen;

    [StringLength(Pond.MaxTypeLength)]
    public string InletType { get; set; }

    [StringLength(Pond.MaxTypeLength)]
    public string OutletType { get; set; }

    [StringLength(Pond.MaxAerationLength)]
    public string AerationSystem { get; set; }

    /// <summary>Empty means the pond uses the farm's farming system.</summary>
    public FarmingSystem? FarmingSystemOverride { get; set; }

    [Range(-90, 90)]
    public decimal? Latitude { get; set; }

    [Range(-180, 180)]
    public decimal? Longitude { get; set; }

    /// <summary>Optional note recorded in the pond history for an infrastructure change.</summary>
    [StringLength(500)]
    public string ChangeNote { get; set; }
}

public class PondListDto
{
    public Guid Id { get; set; }
    public string PondCode { get; set; }

    /// <summary>Prefix name plus number, e.g. "Grow-out Pond 3".</summary>
    public string Name { get; set; }

    public Guid PrefixId { get; set; }
    public int Number { get; set; }

    /// <summary>Farm-wide sequential pond number used as the PP segment in harvest lot codes (DEC-83).</summary>
    public int? LotNumber { get; set; }

    public decimal? LengthM { get; set; }
    public decimal? WidthM { get; set; }
    public decimal AreaM2 { get; set; }
    public decimal MaxDepthM { get; set; }
    public PondConstructionType ConstructionType { get; set; }

    /// <summary>Effective farming system (the pond's override, else the farm's).</summary>
    public FarmingSystem FarmingSystem { get; set; }

    public FarmingSystem? FarmingSystemOverride { get; set; }
    public PondManualStatus ManualStatus { get; set; }
    public PondDisplayStatus Status { get; set; }
    public bool IsArchived { get; set; }
    public bool IsReserved { get; set; }
    public string ReservedByDelivery { get; set; }
    public Guid? CurrentBatchId { get; set; }
    public string CurrentBatchCode { get; set; }

    /// <summary>Set when the farming system is unusual for the construction type (warning only).</summary>
    public string SystemWarning { get; set; }
}

public class PondDetailDto : PondEditDto
{
    public string PondCode { get; set; }
    public string Name { get; set; }

    /// <summary>Farm-wide sequential pond number used as the PP segment in harvest lot codes (DEC-83).</summary>
    public int? LotNumber { get; set; }

    /// <summary>Effective farming system (override, else the farm's).</summary>
    public FarmingSystem FarmingSystem { get; set; }

    /// <summary>The farm's farming system, shown as the inherited value.</summary>
    public FarmingSystem FarmFarmingSystem { get; set; }

    public PondManualStatus ManualStatus { get; set; }
    public PondDisplayStatus Status { get; set; }
    public bool IsArchived { get; set; }
    public bool IsReserved { get; set; }
    public string ReservedByDelivery { get; set; }

    /// <summary>True when the pond can be archived now: it has no open batch and no preparation round in progress.</summary>
    public bool CanArchive { get; set; }

    public Guid? CurrentBatchId { get; set; }
    public string CurrentBatchCode { get; set; }
    public string SystemWarning { get; set; }

    public List<PondHistoryDto> History { get; set; } = new();
    public List<PondBatchSummaryDto> Batches { get; set; } = new();

    /// <summary>The open preparation round (null when none), then earlier rounds, newest first.</summary>
    public PreparationRoundDto OpenRound { get; set; }
    public List<PreparationRoundDto> PastRounds { get; set; } = new();
    public bool CanAddPreparationEntry { get; set; }
    public bool CanMarkPrepared { get; set; }

    /// <summary>Fields that cannot be changed now, by camelCase name, with the reason to show beside the field.</summary>
    public Dictionary<string, string> LockedFields { get; set; } = new();

    /// <summary>True when changing area or depth needs a change note (the pond has closed batches that keep their own area).</summary>
    public bool SizeChangeNeedsNote { get; set; }

    /// <summary>Whole days since the pond was marked Prepared (null when it is not Prepared).</summary>
    public int? PreparedDaysAgo { get; set; }

    /// <summary>Set when a Prepared pond has waited long enough that it should be checked before stocking.</summary>
    public string PreparationWarning { get; set; }
}

public class PondPrefixDto
{
    public Guid Id { get; set; }

    [Required, StringLength(PondNamePrefix.MaxNameLength)]
    public string Name { get; set; }

    /// <summary>Create only: 1–6 capital letters; suggested from the name's initials when empty. Fixed after creation.</summary>
    [StringLength(PondNamePrefix.MaxShortCodeLength)]
    public string ShortCode { get; set; }

    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;

    /// <summary>Read only.</summary>
    public int PondCount { get; set; }

    /// <summary>Read only: the number the next pond with this prefix gets by default.</summary>
    public int NextNumber { get; set; }
}

public class PreparationRoundDto
{
    public Guid Id { get; set; }
    public DateTime StartedAtUtc { get; set; }
    public DateTime? PreparedAtUtc { get; set; }
    public string PreparedBy { get; set; }
    public DateTime? UsedAtUtc { get; set; }
    public Guid? UsedByBatchId { get; set; }
    public string UsedByBatchCode { get; set; }
    public List<PreparationEntryDto> Entries { get; set; } = new();

    /// <summary>Pond stock applied in this round, at each lot's cost (DEC-201).</summary>
    public decimal StockCost { get; set; }

    /// <summary>
    /// Whether its entries can still be corrected (DEC-201): while the round is being worked on, or after stocking until
    /// the batch closes. After stocking a correction needs a reason.
    /// </summary>
    public bool CanEditEntries { get; set; }
    public bool EditNeedsReason { get; set; }
}

public class PreparationUsageDto
{
    public Guid LotId { get; set; }
    public string LotNumber { get; set; }
    public string ItemName { get; set; }

    /// <summary>The item's type from the farm's own presets (DEC-189), e.g. Lime; null when the item has none (DEC-205).</summary>
    public string ItemType { get; set; }
    public decimal Quantity { get; set; }
    public string Unit { get; set; }
    public decimal Cost { get; set; }
}

public class PreparationEntryDto
{
    public Guid Id { get; set; }
    public DateTime ObservedAtUtc { get; set; }
    public PreparationEntryKind Kind { get; set; }
    public string Description { get; set; }
    public List<PreparationUsageDto> Usages { get; set; } = new();
    public string RecordedBy { get; set; }
}

public class AddPreparationEntryInput
{
    public Guid PondId { get; set; }

    /// <summary>When the work was done (ISO with offset); not in the future.</summary>
    public DateTime ObservedAt { get; set; }

    /// <summary>Required for work done; an optional note on an application.</summary>
    [StringLength(PondPreparationEntry.MaxDescriptionLength)]
    public string Description { get; set; }

    /// <summary>Work done (free text) or pond stock applied (DEC-201).</summary>
    public PreparationEntryKind Kind { get; set; } = PreparationEntryKind.Work;

    /// <summary>Applications only.</summary>

    /// <summary>Applications only: the pond stock lots and quantities used.</summary>
    public List<Logbooks.Dto.UsageLineInput> Usages { get; set; } = new();

    /// <summary>Client-generated id that makes retries duplicate-safe (spec Section 5).</summary>
    public Guid ClientRequestId { get; set; }
}

public class PreparationChangeInput
{
    public Guid PondId { get; set; }

    [Required, StringLength(500)]
    public string Reason { get; set; }
}

public class EditPreparationEntryInput
{
    public Guid EntryId { get; set; }

    /// <summary>When the work was done (ISO with offset); not in the future.</summary>
    public DateTime ObservedAt { get; set; }

    [StringLength(PondPreparationEntry.MaxDescriptionLength)]
    public string Description { get; set; }

    /// <summary>Work done (free text) or pond stock applied (DEC-201).</summary>
    public PreparationEntryKind Kind { get; set; } = PreparationEntryKind.Work;

    /// <summary>Applications only.</summary>

    /// <summary>Applications only: the pond stock lots and quantities used.</summary>
    public List<Logbooks.Dto.UsageLineInput> Usages { get; set; } = new();

    /// <summary>Required once the round's pond is stocked (DEC-201); kept in the pond history.</summary>
    [StringLength(500)]
    public string Reason { get; set; }
}

public class PreparationEntryResultDto
{
    public Guid Id { get; set; }

    /// <summary>Stock shortfall, low stock or expired lot (they never block the save).</summary>
    public List<string> Warnings { get; set; } = new();
}

public class VoidPreparationEntryInput
{
    public Guid EntryId { get; set; }

    [Required, StringLength(500)]
    public string Reason { get; set; }
}

public class PondHistoryDto
{
    public DateTime ChangeDateUtc { get; set; }
    public PondChangeType ChangeType { get; set; }
    public string Description { get; set; }
    public string RecordedBy { get; set; }
}

public class PondBatchSummaryDto
{
    public Guid Id { get; set; }
    public string BatchCode { get; set; }
    public string CycleCode { get; set; }
    public BatchStatus Status { get; set; }
    public DateOnly? StockingDate { get; set; }
}

public class SetPondStatusInput
{
    public Guid Id { get; set; }
    public PondManualStatus ManualStatus { get; set; }

    [StringLength(500)]
    public string Note { get; set; }
}

/// <summary>Pond Configuration and Status Tracking (Refs 4.1, 4.2), with the farm's pond name prefixes.</summary>
[AbpAuthorize(PermissionNames.Ponds)]
public class PondAppService : CapstoneAppServiceBase
{
    private readonly IRepository<Pond, Guid> _ponds;
    private readonly IRepository<PondNamePrefix, Guid> _prefixes;
    private readonly IRepository<PondHistory, Guid> _history;
    private readonly IRepository<PondBatch, Guid> _batches;
    private readonly IRepository<PondPreparationRound, Guid> _rounds;
    private readonly IRepository<PondPreparationEntry, Guid> _entries;
    private readonly IRepository<FryDeliveryPondAllocation, Guid> _allocations;
    private readonly IRepository<FryDelivery, Guid> _deliveries;
    private readonly Inventory.InventoryManager _inventory;
    private readonly IRepository<Inventory.StockMovement, Guid> _movements;

    public PondAppService(IRepository<Pond, Guid> ponds, IRepository<PondNamePrefix, Guid> prefixes, IRepository<PondHistory, Guid> history,
        IRepository<PondBatch, Guid> batches, IRepository<PondPreparationRound, Guid> rounds, IRepository<PondPreparationEntry, Guid> entries,
        IRepository<FryDeliveryPondAllocation, Guid> allocations, IRepository<FryDelivery, Guid> deliveries,
        Inventory.InventoryManager inventory, IRepository<Inventory.StockMovement, Guid> movements)
    {
        _inventory = inventory;
        _movements = movements;
        _ponds = ponds;
        _prefixes = prefixes;
        _history = history;
        _batches = batches;
        _rounds = rounds;
        _entries = entries;
        _allocations = allocations;
        _deliveries = deliveries;
    }

    /// <summary>
    /// Pond operating status precedence (spec Section 5): manual status; a Stocked batch; an open preparation round
    /// (Prepared or Under preparation); a Harvested or Failed batch not yet closed; otherwise Available.
    /// </summary>
    public static PondDisplayStatus DeriveStatus(PondManualStatus manual, BatchStatus? openBatch, bool hasOpenRound = false, bool roundPrepared = false)
    {
        if (manual == PondManualStatus.Inactive)
        {
            return PondDisplayStatus.Inactive;
        }

        if (manual == PondManualStatus.UnderMaintenance)
        {
            return PondDisplayStatus.UnderMaintenance;
        }

        if (openBatch == BatchStatus.Stocked)
        {
            return PondDisplayStatus.InProduction;
        }

        if (hasOpenRound)
        {
            return roundPrepared ? PondDisplayStatus.Prepared : PondDisplayStatus.UnderPreparation;
        }

        return openBatch is BatchStatus.Harvested or BatchStatus.Failed ? PondDisplayStatus.PostHarvest : PondDisplayStatus.Available;
    }

    /// <summary>The farm's default farming system, available to users who can manage ponds without granting access to all farm settings.</summary>
    public virtual async Task<FarmingSystem> GetFarmFarmingSystem() => (await Farm.GetSettingsAsync()).FarmingSystem;

    /// <summary>The farm's ponds. Archived ponds are left out unless asked for.</summary>
    public virtual async Task<List<PondListDto>> GetAll(bool includeArchived = false)
    {
        var farmSystem = (await Farm.GetSettingsAsync()).FarmingSystem;
        var ponds = await _ponds.GetAll().AsNoTracking().Include(p => p.Prefix).Where(p => includeArchived || !p.IsArchived).OrderBy(p => p.PondCode).ToListAsync();
        var open = await _batches.GetAll().AsNoTracking().Where(b => b.Status != BatchStatus.Closed)
            .Select(b => new { b.PondId, b.Id, b.BatchCode, b.Status }).ToListAsync();
        var rounds = await _rounds.GetAll().AsNoTracking().Where(r => r.UsedAtUtc == null).Select(r => new { r.PondId, r.PreparedAtUtc }).ToListAsync();
        var reservations = await _allocations.GetAll().AsNoTracking().Where(a => a.ReleasedAtUtc == null && a.FulfilledAtUtc == null)
            .Select(a => new { a.PondId, a.DeliveryId }).ToListAsync();
        var reservationDeliveryIds = reservations.Select(a => a.DeliveryId).Distinct().ToList();
        var reservationDeliveries = await _deliveries.GetAll().AsNoTracking().Where(d => reservationDeliveryIds.Contains(d.Id))
            .Select(d => new { d.Id, d.FryReceiptNo }).ToListAsync();
        return ponds.Select(p =>
        {
            var batch = open.FirstOrDefault(b => b.PondId == p.Id);
            var round = rounds.FirstOrDefault(r => r.PondId == p.Id);
            var system = p.EffectiveFarmingSystem(farmSystem);
            var reservation = reservations.FirstOrDefault(a => a.PondId == p.Id);
            return new PondListDto
            {
                Id = p.Id, PondCode = p.PondCode, Name = PondNaming.DisplayName(p.Prefix?.Name, p.Number), PrefixId = p.PrefixId, Number = p.Number, LotNumber = p.LotNumber,
                LengthM = p.LengthM, WidthM = p.WidthM, AreaM2 = p.AreaM2, MaxDepthM = p.MaxDepthM,
                ConstructionType = p.ConstructionType, FarmingSystem = system, FarmingSystemOverride = p.FarmingSystemOverride,
                ManualStatus = p.ManualStatus,
                Status = p.IsArchived ? PondDisplayStatus.Archived : DeriveStatus(p.ManualStatus, batch?.Status, round != null, round?.PreparedAtUtc != null),
                IsArchived = p.IsArchived, IsReserved = reservation != null,
                ReservedByDelivery = reservation == null ? null : reservationDeliveries.FirstOrDefault(d => d.Id == reservation.DeliveryId)?.FryReceiptNo,
                CurrentBatchId = batch?.Id, CurrentBatchCode = batch?.BatchCode,
                SystemWarning = PondSystemRules.GetWarning(p.ConstructionType, system),
            };
        }).ToList();
    }

    public virtual async Task<PondDetailDto> Get(Guid id)
    {
        var farmSystem = (await Farm.GetSettingsAsync()).FarmingSystem;
        var p = await _ponds.GetAll().AsNoTracking().Include(x => x.Prefix).FirstOrDefaultAsync(x => x.Id == id) ?? throw new UserFriendlyException("Pond not found.");
        var history = await _history.GetAll().AsNoTracking().Where(h => h.PondId == id).OrderByDescending(h => h.ChangeDateUtc).ToListAsync();
        var batches = await _batches.GetAll().AsNoTracking().Include(b => b.Cycle).Where(b => b.PondId == id)
            .OrderByDescending(b => b.StockedAtUtc).ToListAsync();
        var rounds = await _rounds.GetAll().AsNoTracking().Where(r => r.PondId == id).OrderByDescending(r => r.StartedAtUtc).ToListAsync();
        var roundIds = rounds.Select(r => r.Id).ToList();
        var entries = await _entries.GetAll().AsNoTracking().Where(e => roundIds.Contains(e.RoundId)).OrderBy(e => e.ObservedAtUtc).ToListAsync();
        var names = await GetUserNamesAsync(history.Select(h => h.CreatorUserId).Concat(entries.Select(e => e.CreatorUserId)).Concat(rounds.Select(r => r.PreparedByUserId)));
        var usages = await PreparationUsageAsync(entries.Select(e => e.Id).ToList());
        var canManagePonds = await IsGrantedAsync(PermissionNames.Ponds_Manage);
        var canPrepareEntries = await IsGrantedAsync(PermissionNames.Ponds_Prepare);
        var open = batches.FirstOrDefault(b => b.Status != BatchStatus.Closed);
        var openRound = rounds.FirstOrDefault(r => r.UsedAtUtc == null);
        var system = p.EffectiveFarmingSystem(farmSystem);
        PreparationRoundDto MapRound(PondPreparationRound r) => new()
        {
            Id = r.Id, StartedAtUtc = r.StartedAtUtc, PreparedAtUtc = r.PreparedAtUtc, PreparedBy = NameOf(names, r.PreparedByUserId), UsedAtUtc = r.UsedAtUtc,
            UsedByBatchId = batches.FirstOrDefault(b => b.PreparationRoundId == r.Id)?.Id,
            UsedByBatchCode = batches.FirstOrDefault(b => b.PreparationRoundId == r.Id)?.BatchCode,
            Entries = entries.Where(e => e.RoundId == r.Id).Select(e => new PreparationEntryDto
            {
                Id = e.Id, ObservedAtUtc = e.ObservedAtUtc, Kind = e.Kind, Description = e.Description,
                Usages = usages.GetValueOrDefault(e.Id) ?? new(), RecordedBy = NameOf(names, e.CreatorUserId),
            }).ToList(),
            StockCost = entries.Where(e => e.RoundId == r.Id).Sum(e => usages.GetValueOrDefault(e.Id)?.Sum(u => u.Cost) ?? 0m),
            CanEditEntries = EditRule(r, batches.FirstOrDefault(b => b.PreparationRoundId == r.Id)?.Status, canPrepareEntries, canManagePonds) == null,
            EditNeedsReason = r.UsedAtUtc != null,
        };
        var status = p.IsArchived ? PondDisplayStatus.Archived : DeriveStatus(p.ManualStatus, open?.Status, openRound != null, openRound?.PreparedAtUtc != null);
        var reservation = await _allocations.GetAll().AsNoTracking().Where(a => a.PondId == id && a.ReleasedAtUtc == null && a.FulfilledAtUtc == null)
            .Select(a => new { a.DeliveryId }).FirstOrDefaultAsync();
        var reservedBy = reservation == null ? null : await _deliveries.GetAll().AsNoTracking().Where(d => d.Id == reservation.DeliveryId).Select(d => d.FryReceiptNo).FirstOrDefaultAsync();
        var canPrepare = await IsGrantedAsync(PermissionNames.Ponds_Prepare);
        int? preparedDays = openRound?.PreparedAtUtc == null ? null : Math.Max(0, (int)(DateTime.UtcNow - openRound.PreparedAtUtc.Value).TotalDays);
        return new PondDetailDto
        {
            Id = p.Id, PondCode = p.PondCode, Name = PondNaming.DisplayName(p.Prefix?.Name, p.Number), PrefixId = p.PrefixId,
            Number = p.Number, LotNumber = p.LotNumber, LengthM = p.LengthM, WidthM = p.WidthM, AreaM2 = p.AreaM2, MaxDepthM = p.MaxDepthM,
            ConstructionType = p.ConstructionType, InletType = p.InletType, OutletType = p.OutletType,
            AerationSystem = p.AerationSystem, FarmingSystemOverride = p.FarmingSystemOverride, FarmingSystem = system, FarmFarmingSystem = farmSystem,
            Latitude = p.Latitude, Longitude = p.Longitude,
            ManualStatus = p.ManualStatus, Status = status, IsArchived = p.IsArchived, IsReserved = reservation != null, ReservedByDelivery = reservedBy, CanArchive = !p.IsArchived && open == null && openRound == null,
            CurrentBatchId = open?.Id, CurrentBatchCode = open?.BatchCode,
            OpenRound = openRound == null ? null : MapRound(openRound),
            PastRounds = rounds.Where(r => r.UsedAtUtc != null).Select(MapRound).ToList(),
            CanAddPreparationEntry = canPrepare && CanPrepare(p, open?.Status, openRound),
            CanMarkPrepared = canPrepare && openRound != null && openRound.PreparedAtUtc == null && entries.Any(e => e.RoundId == openRound.Id),
            PreparedDaysAgo = preparedDays,
            PreparationWarning = preparedDays >= PondPreparationRound.StaleAfterDays
                ? $"Prepared {preparedDays} days ago. Check the pond (water, bottom, dikes) and add an entry or reopen the preparation before stocking."
                : null,
            SystemWarning = PondSystemRules.GetWarning(p.ConstructionType, system),
            LockedFields = p.IsArchived ? new Dictionary<string, string>() : BuildLockedFields(batches.Count > 0, open?.BatchCode),
            SizeChangeNeedsNote = batches.Count > 0 && open == null,
            History = history.Select(h => new PondHistoryDto { ChangeDateUtc = h.ChangeDateUtc, ChangeType = h.ChangeType, Description = h.Description, RecordedBy = NameOf(names, h.CreatorUserId) }).ToList(),
            Batches = batches.Select(b => new PondBatchSummaryDto { Id = b.Id, BatchCode = b.BatchCode, CycleCode = b.Cycle?.CycleCode, Status = b.Status, StockingDate = b.StockingDate }).ToList(),
        };
    }

    /// <summary>The same rules as Update, reported per field so the page can show what is locked and why.</summary>
    private static Dictionary<string, string> BuildLockedFields(bool hasBatch, string openBatchCode)
    {
        var locked = new Dictionary<string, string>
        {
            ["constructionType"] = "Set when the pond was created, because its name and code depend on it. A different construction is a different pond.",
        };
        if (hasBatch)
        {
        }

        if (openBatchCode != null)
        {
            var open = $"Locked while batch {openBatchCode} is open.";
            locked["areaM2"] = open;
            locked["maxDepthM"] = open;
            locked["farmingSystemOverride"] = open;
        }

        return locked;
    }

    /// <summary>Creates a pond. Its name and code come from the prefix and number (e.g. "Grow-out Pond 3", "GP-03") and never change.</summary>
    [AbpAuthorize(PermissionNames.Ponds_Manage)]
    public virtual async Task<Guid> Create(PondEditDto input)
    {
        // Without a prefix the name comes from the construction type ("Earthen Pond 3", code EP-03).
        var prefix = input.PrefixId.HasValue
            ? await _prefixes.FirstOrDefaultAsync(x => x.Id == input.PrefixId.Value) ?? throw new UserFriendlyException("Pond name prefix not found.")
            : await EnsureConstructionPrefixAsync(input.ConstructionType);
        if (!prefix.IsActive)
        {
            throw new UserFriendlyException(input.PrefixId.HasValue
                ? $"The prefix '{prefix.Name}' was removed. Choose another prefix."
                : $"The default prefix '{prefix.Name}' for this construction type was removed. Restore it under Ponds › Prefixes, or choose another prefix.");
        }

        var number = input.Number ?? await NextNumberAsync(prefix.Id);
        if (number < 1 || number > Pond.MaxNumber)
        {
            throw new UserFriendlyException($"The pond number must be between 1 and {Pond.MaxNumber}.");
        }

        if (await _ponds.GetAll().AnyAsync(p => p.PrefixId == prefix.Id && p.Number == number))
        {
            throw new UserFriendlyException($"{PondNaming.DisplayName(prefix.Name, number)} already exists. The next free number is {await NextNumberAsync(prefix.Id)}.");
        }

        var code = PondNaming.FormatCode(prefix.ShortCode, number);
        if (await _ponds.GetAll().AnyAsync(p => p.PondCode == code))
        {
            throw new UserFriendlyException($"Pond ID '{code}' is already used in this farm. Choose another number.");
        }

        var pond = new Pond { PrefixId = prefix.Id, Number = number, PondCode = code };
        // Lot code pond number (DEC-83): the next one for the farm, archived ponds included, never reused.
        pond.LotNumber = (await _ponds.GetAll().MaxAsync(p => p.LotNumber) ?? 0) + 1;
        Apply(pond, input);
        var id = await _ponds.InsertAndGetIdAsync(pond);
        await _history.InsertAsync(new PondHistory
        {
            PondId = id,
            ChangeDateUtc = DateTime.UtcNow,
            ChangeType = PondChangeType.Created,
            Description = $"Pond {code} ({PondNaming.DisplayName(prefix.Name, number)}) created ({AreaOf(input):0.##} m², max depth {input.MaxDepthM:0.##} m). Status Available.",
        });
        return id;
    }

    /// <summary>Updates pond details. The prefix, number and code stay as created.</summary>
    [AbpAuthorize(PermissionNames.Ponds_Manage)]
    public virtual async Task Update(PondEditDto input)
    {
        var pond = await _ponds.GetAsync(input.Id);
        EnsureNotArchived(pond);
        var statuses = await _batches.GetAll().Where(b => b.PondId == pond.Id).Select(b => b.Status).ToListAsync();
        var hasBatch = statuses.Count > 0;
        var hasOpenBatch = statuses.Any(s => s != BatchStatus.Closed);

        // The pond's name and code were made from its construction type, so it is fixed from creation on.
        if (input.ConstructionType != pond.ConstructionType)
        {
            throw new UserFriendlyException("The construction type is set when the pond is created and cannot change, because the pond's name and code depend on it. A different construction is a different pond; add a new pond instead.");
        }

        var sizeChanged = AreaOf(input) != pond.AreaM2 || input.LengthM != pond.LengthM || input.WidthM != pond.WidthM || input.MaxDepthM != pond.MaxDepthM;
        if (hasOpenBatch && sizeChanged)
        {
            throw new UserFriendlyException("The area and depths cannot change while this pond has an open batch. Close the batch first.");
        }

        if (hasOpenBatch && input.FarmingSystemOverride != pond.FarmingSystemOverride)
        {
            throw new UserFriendlyException("The farming system cannot change while this pond has an open batch. Close the batch first.");
        }

        if (hasBatch && sizeChanged && string.IsNullOrWhiteSpace(input.ChangeNote))
        {
            throw new UserFriendlyException("Add a note explaining why the area or depth changed. Earlier batches keep the area they were stocked with.");
        }

        var changes = DescribeChanges(pond, input);
        Apply(pond, input);
        if (changes.Count > 0 || !string.IsNullOrWhiteSpace(input.ChangeNote))
        {
            var text = string.Join("; ", changes);
            if (!string.IsNullOrWhiteSpace(input.ChangeNote))
            {
                text = string.IsNullOrEmpty(text) ? input.ChangeNote.Trim() : $"{text}. Note: {input.ChangeNote.Trim()}";
            }

            await _history.InsertAsync(new PondHistory
            {
                PondId = pond.Id, ChangeDateUtc = DateTime.UtcNow, ChangeType = PondChangeType.InfrastructureModification,
                Description = text.Length > PondHistory.MaxDescriptionLength ? text[..PondHistory.MaxDescriptionLength] : text,
            });
        }
    }

    /// <summary>Manual status: Active, Under maintenance or Inactive (deactivation instead of deletion).</summary>
    [AbpAuthorize(PermissionNames.Ponds_Manage)]
    public virtual async Task SetManualStatus(SetPondStatusInput input)
    {
        var pond = await _ponds.GetAsync(input.Id);
        EnsureNotArchived(pond);
        if (pond.ManualStatus == input.ManualStatus)
        {
            return;
        }

        if (input.ManualStatus != PondManualStatus.Active)
        {
            if (await _batches.GetAll().AnyAsync(b => b.PondId == pond.Id && b.Status != BatchStatus.Closed))
            {
                throw new UserFriendlyException("A pond with an open batch cannot be put under maintenance or made inactive. Close the batch first.");
            }

            if (await _rounds.GetAll().AnyAsync(r => r.PondId == pond.Id && r.UsedAtUtc == null))
            {
                throw new UserFriendlyException("This pond has a preparation round in progress. Stock it, or abandon the preparation, before changing its status.");
            }
        }

        var old = pond.ManualStatus;
        pond.ManualStatus = input.ManualStatus;
        await _history.InsertAsync(new PondHistory
        {
            PondId = pond.Id, ChangeDateUtc = DateTime.UtcNow, ChangeType = PondChangeType.StatusChange,
            Description = $"Status {old} → {input.ManualStatus}" + (string.IsNullOrWhiteSpace(input.Note) ? string.Empty : $". {input.Note.Trim()}"),
        });
    }

    private static void EnsureNotArchived(Pond pond)
    {
        if (pond.IsArchived)
        {
            throw new UserFriendlyException($"Pond {pond.PondCode} is archived. Restore it first.");
        }
    }

    /// <summary>
    /// Archives a pond: it stays on record (with its batches, history, number and code) but leaves the pond list and every
    /// choice list. Use it for a pond that is no longer used or was added by mistake. Not allowed while the pond has an
    /// open batch or a preparation round in progress.
    /// </summary>
    [AbpAuthorize(PermissionNames.Ponds_Manage)]
    public virtual async Task Archive(EntityDto<Guid> input)
    {
        var pond = await _ponds.GetAsync(input.Id);
        if (pond.IsArchived)
        {
            return;
        }

        if (await _batches.GetAll().AnyAsync(b => b.PondId == pond.Id && b.Status != BatchStatus.Closed))
        {
            throw new UserFriendlyException($"Pond {pond.PondCode} has an open batch. Close the batch before archiving the pond.");
        }

        if (await _rounds.GetAll().AnyAsync(r => r.PondId == pond.Id && r.UsedAtUtc == null))
        {
            throw new UserFriendlyException($"Pond {pond.PondCode} has a preparation round in progress. Stock it, or abandon the preparation, before archiving the pond.");
        }

        pond.IsArchived = true;
        await _history.InsertAsync(new PondHistory
        {
            PondId = pond.Id, ChangeDateUtc = DateTime.UtcNow, ChangeType = PondChangeType.Archived,
            Description = $"Pond {pond.PondCode} archived.",
        });
    }

    /// <summary>Brings an archived pond back. It returns with the manual status it had when it was archived.</summary>
    [AbpAuthorize(PermissionNames.Ponds_Manage)]
    public virtual async Task Restore(EntityDto<Guid> input)
    {
        var pond = await _ponds.GetAsync(input.Id);
        if (!pond.IsArchived)
        {
            return;
        }

        pond.IsArchived = false;
        await _history.InsertAsync(new PondHistory
        {
            PondId = pond.Id, ChangeDateUtc = DateTime.UtcNow, ChangeType = PondChangeType.Restored,
            Description = $"Pond {pond.PondCode} restored from the archive.",
        });
    }

    // ---------------------------------------------------------------- preparation (Ref 4.3, AC-07)

    /// <summary>
    /// Adds a dated preparation entry. The first entry opens a round and the pond becomes Under preparation.
    /// Allowed when the pond is Available, Post-harvest or Under preparation and its manual status is Active.
    /// </summary>
    [AbpAuthorize(PermissionNames.Ponds_Prepare)]
    public virtual async Task<PreparationEntryResultDto> AddPreparationEntry(AddPreparationEntryInput input)
    {
        if (input.ClientRequestId != Guid.Empty)
        {
            await OneRequestAtATimeAsync("preparation", input.ClientRequestId);
            var saved = await _entries.GetAll().Where(e => e.ClientRequestId == input.ClientRequestId).Select(e => (Guid?)e.Id).FirstOrDefaultAsync();
            if (saved.HasValue)
            {
                return new PreparationEntryResultDto { Id = saved.Value };
            }
        }

        var lines = await CheckEntryAsync(input.Kind, input.Description, input.Usages);

        var pond = await _ponds.FirstOrDefaultAsync(p => p.Id == input.PondId) ?? throw new UserFriendlyException("Pond not found.");
        var open = await _batches.GetAll().Where(b => b.PondId == pond.Id && b.Status != BatchStatus.Closed).Select(b => (BatchStatus?)b.Status).FirstOrDefaultAsync();
        var round = await _rounds.FirstOrDefaultAsync(r => r.PondId == pond.Id && r.UsedAtUtc == null);
        if (!CanPrepare(pond, open, round))
        {
            throw new UserFriendlyException(round?.PreparedAtUtc != null
                ? $"Pond {pond.PondCode} is already marked Prepared. It is ready to stock."
                : $"Pond {pond.PondCode} cannot be prepared now (status: {DeriveStatus(pond.ManualStatus, open, round != null, round?.PreparedAtUtc != null)}).");
        }

        var observedAt = FarmClock.ToUtc(input.ObservedAt);
        if (observedAt > DateTime.UtcNow.AddMinutes(5))
        {
            throw new UserFriendlyException("The preparation date and time cannot be in the future.");
        }

        if (round == null)
        {
            round = new PondPreparationRound { PondId = pond.Id, StartedAtUtc = observedAt };
            round.Id = await _rounds.InsertAndGetIdAsync(round);
        }
        else if (observedAt < round.StartedAtUtc)
        {
            round.StartedAtUtc = observedAt;
        }

        var entry = new PondPreparationEntry
        {
            RoundId = round.Id, ObservedAtUtc = observedAt, Kind = input.Kind,
            Description = (input.Description ?? string.Empty).Trim(),
            ClientRequestId = input.ClientRequestId == Guid.Empty ? Guid.NewGuid() : input.ClientRequestId,
        };
        entry.Id = await _entries.InsertAndGetIdAsync(entry);
        return new PreparationEntryResultDto { Id = entry.Id, Warnings = await RecordUsageAsync(entry, lines, null) };
    }

    /// <summary>Mark Prepared: the open round needs at least one entry. The pond becomes Prepared and appears in the stepper.</summary>
    [AbpAuthorize(PermissionNames.Ponds_Prepare)]
    public virtual async Task MarkPrepared(MarkPreparedInput input)
    {
        var round = await _rounds.FirstOrDefaultAsync(r => r.PondId == input.Id && r.UsedAtUtc == null)
                    ?? throw new UserFriendlyException("Add a preparation entry first; there is no preparation in progress for this pond.");
        if (round.PreparedAtUtc != null)
        {
            throw new UserFriendlyException("This pond is already marked Prepared.");
        }

        if (!await _entries.GetAll().AnyAsync(e => e.RoundId == round.Id))
        {
            throw new UserFriendlyException("Add at least one preparation entry before marking the pond Prepared.");
        }

        // DEC-262: when the pond was ready, which may be earlier than today; never before its last entry.
        var lastEntryUtc = await _entries.GetAll().Where(e => e.RoundId == round.Id).MaxAsync(e => (DateTime?)e.ObservedAtUtc);
        round.PreparedAtUtc = ActionTime.Resolve(input.PreparedAt, lastEntryUtc, await Farm.GetTimeZoneAsync(), "The prepared date", "the last preparation entry");
        round.PreparedByUserId = AbpSession.UserId;
    }

    /// <summary>Takes a Prepared pond back to Under preparation (e.g. rework after heavy rain). The reason goes in the pond history.</summary>
    [AbpAuthorize(PermissionNames.Ponds_Manage)]
    public virtual async Task ReopenPreparation(PreparationChangeInput input)
    {
        var round = await OpenRoundForChangeAsync(input);
        if (round.PreparedAtUtc == null)
        {
            throw new UserFriendlyException("This pond is not marked Prepared, so there is nothing to reopen.");
        }

        round.PreparedAtUtc = null;
        round.PreparedByUserId = null;
        await LogPreparationChangeAsync(input.PondId, "Preparation reopened", input.Reason);
    }

    /// <summary>Discards the open preparation round (kept for the record, never used) so the pond is free again.</summary>
    [AbpAuthorize(PermissionNames.Ponds_Manage)]
    public virtual async Task AbandonPreparation(PreparationChangeInput input)
    {
        var round = await OpenRoundForChangeAsync(input);
        round.UsedAtUtc = DateTime.UtcNow;
        await LogPreparationChangeAsync(input.PondId, "Preparation abandoned", input.Reason);
    }

    /// <summary>
    /// Corrects a preparation entry (DEC-201): while the round is being worked on, or after stocking until the batch
    /// closes, with a reason. Changed stock is reversed and used again, so the batch's cost follows. The old entry goes
    /// in the pond history and the change in the activity log.
    /// </summary>
    [AbpAuthorize(PermissionNames.Ponds_Prepare)]
    public virtual async Task<PreparationEntryResultDto> EditPreparationEntry(EditPreparationEntryInput input)
    {
        var (entry, round, batch) = await EditableEntryAsync(input.EntryId, input.Reason);
        var observedAt = FarmClock.ToUtc(input.ObservedAt);
        if (observedAt > DateTime.UtcNow.AddMinutes(5))
        {
            throw new UserFriendlyException("The preparation date and time cannot be in the future.");
        }

        if (batch?.StockedAtUtc != null && observedAt > batch.StockedAtUtc.Value)
        {
            throw new UserFriendlyException($"Preparation happens before stocking. Choose a time before batch {batch.BatchCode} was stocked.");
        }

        var lines = await CheckEntryAsync(input.Kind, input.Description, input.Usages);
        var before = await DescribeEntryAsync(entry);
        var oldLines = (await PreparationUsageAsync(new List<Guid> { entry.Id })).GetValueOrDefault(entry.Id) ?? new();
        var stockChanged = oldLines.Count != lines.Count
                           || oldLines.Zip(lines).Any(p => p.First.LotId != p.Second.Lot.Id || p.First.Quantity != p.Second.Quantity)
                           || entry.ObservedAtUtc != observedAt;

        entry.ObservedAtUtc = observedAt;
        entry.Kind = input.Kind;
        entry.Description = (input.Description ?? string.Empty).Trim();
        await SetRoundStartAsync(round, entry.Id, observedAt);
        var warnings = new List<string>();
        if (stockChanged)
        {
            await _inventory.ReverseUsageForPreparationEntryAsync(entry.Id, DateTime.UtcNow, Truncate($"Correction of preparation entry. {input.Reason?.Trim()}".Trim(), Inventory.StockMovement.MaxReasonLength));
            warnings = await RecordUsageAsync(entry, lines, batch?.Id);
        }

        var why = string.IsNullOrWhiteSpace(input.Reason) ? string.Empty : $"{input.Reason.Trim()} ";
        var forBatch = batch == null ? string.Empty : $" (batch {batch.BatchCode})";
        await LogPreparationChangeAsync(round.PondId, $"Preparation entry edited{forBatch}", $"{why}Was: {before} Now: {await DescribeEntryAsync(entry)}");
        return new PreparationEntryResultDto { Id = entry.Id, Warnings = warnings };
    }

    /// <summary>Removes a mistaken preparation entry (kept as a soft-deleted record). The reason goes in the pond history.</summary>
    [AbpAuthorize(PermissionNames.Ponds_Prepare)]
    public virtual async Task VoidPreparationEntry(VoidPreparationEntryInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Reason))
        {
            throw new UserFriendlyException("Enter a reason.");
        }

        var (entry, round, batch) = await EditableEntryAsync(input.EntryId, input.Reason);
        if (round.UsedAtUtc != null && await _entries.CountAsync(e => e.RoundId == round.Id) <= 1)
        {
            throw new UserFriendlyException("A stocked pond's preparation keeps at least one entry. Edit this entry instead.");
        }

        var described = await DescribeEntryAsync(entry);
        await _inventory.ReverseUsageForPreparationEntryAsync(entry.Id, DateTime.UtcNow, Truncate($"Preparation entry removed. {input.Reason.Trim()}", Inventory.StockMovement.MaxReasonLength));
        await SetRoundStartAsync(round, entry.Id, null);
        await _entries.DeleteAsync(entry);
        var forBatch = batch == null ? string.Empty : $" (batch {batch.BatchCode})";
        await LogPreparationChangeAsync(round.PondId, $"Preparation entry removed{forBatch}", $"{input.Reason.Trim()} Entry: {described}");
    }

    /// <summary>
    /// Why a round's entries cannot change now, or null when they can (DEC-201): an open round until it is marked
    /// Prepared; a stocked round until its batch closes, by someone who can manage ponds; never an abandoned round.
    /// </summary>
    private static string EditRule(PondPreparationRound round, BatchStatus? batchStatus, bool canPrepare, bool canManage)
    {
        if (round.UsedAtUtc == null)
        {
            if (!canPrepare)
            {
                return "You do not have permission to change preparation entries.";
            }

            return round.PreparedAtUtc != null ? "The pond is marked Prepared. Reopen the preparation before changing its entries." : null;
        }

        if (batchStatus == null)
        {
            return "This preparation round was abandoned, so its entries can no longer change.";
        }

        if (batchStatus == BatchStatus.Closed)
        {
            return "The batch stocked from this preparation is closed, so its preparation can no longer change.";
        }

        return canManage ? null : "Only someone who can manage ponds can correct the preparation of a stocked pond.";
    }

    private async Task<(PondPreparationEntry Entry, PondPreparationRound Round, PondBatch Batch)> EditableEntryAsync(Guid entryId, string reason)
    {
        var entry = await _entries.FirstOrDefaultAsync(e => e.Id == entryId) ?? throw new UserFriendlyException("Preparation entry not found.");
        var round = await _rounds.GetAsync(entry.RoundId);
        var batch = round.UsedAtUtc == null ? null : await _batches.FirstOrDefaultAsync(b => b.PreparationRoundId == round.Id);
        var rule = EditRule(round, batch?.Status, await IsGrantedAsync(PermissionNames.Ponds_Prepare), await IsGrantedAsync(PermissionNames.Ponds_Manage));
        if (rule != null)
        {
            throw new UserFriendlyException(rule);
        }

        if (batch != null && string.IsNullOrWhiteSpace(reason))
        {
            throw new UserFriendlyException($"Pond {batch.BatchCode} is already stocked. Enter a reason for the correction; it is kept in the pond history.");
        }

        return (entry, round, batch);
    }

    /// <summary>Checks an entry's content and returns its stock lines with their lots (DEC-201).</summary>
    private async Task<List<(Inventory.InventoryLot Lot, decimal Quantity)>> CheckEntryAsync(PreparationEntryKind kind, string description, List<Logbooks.Dto.UsageLineInput> usages)
    {
        var lines = new List<(Inventory.InventoryLot, decimal)>();
        if (kind == PreparationEntryKind.Work)
        {
            if (string.IsNullOrWhiteSpace(description))
            {
                throw new UserFriendlyException("Describe the work done.");
            }

            return lines;
        }

        if (kind != PreparationEntryKind.Application)
        {
            throw new UserFriendlyException("Choose Work done or Applied.");
        }

        if (usages == null || usages.Count == 0 || usages.Any(u => u.Quantity <= 0))
        {
            throw new UserFriendlyException("Choose the pond stock lot and enter a quantity greater than zero.");
        }

        foreach (var u in usages)
        {
            var lot = await _inventory.GetLotWithItemAsync(u.LotId);
            if (lot.Item.Category == Inventory.InventoryCategory.Feed)
            {
                throw new UserFriendlyException("Feed is not applied in preparation. Choose a pond stock lot such as lime, chlorine, fertilizer or probiotic.");
            }

            lines.Add((lot, u.Quantity));
        }

        return lines;
    }

    private async Task<List<string>> RecordUsageAsync(PondPreparationEntry entry, List<(Inventory.InventoryLot Lot, decimal Quantity)> lines, Guid? batchId)
    {
        var warnings = new List<string>();
        var zone = await Farm.GetTimeZoneAsync();
        foreach (var (lot, quantity) in lines)
        {
            var result = await _inventory.RecordUsageAsync(lot, quantity, batchId, entry.ObservedAtUtc, usedOn: FarmClock.LocalDate(entry.ObservedAtUtc, zone), preparationEntryId: entry.Id);
            if (!string.IsNullOrEmpty(result.Warning))
            {
                warnings.Add(result.Warning);
            }
        }

        return warnings;
    }

    /// <summary>Each entry's stock still used (usage less reversals), by lot, at each lot's cost.</summary>
    private async Task<Dictionary<Guid, List<PreparationUsageDto>>> PreparationUsageAsync(List<Guid> entryIds)
    {
        if (entryIds.Count == 0)
        {
            return new();
        }

        var rows = await _movements.GetAll().AsNoTracking().Include(m => m.Lot).ThenInclude(l => l.Item)
            .Where(m => m.PreparationEntryId != null && entryIds.Contains(m.PreparationEntryId.Value))
            .ToListAsync();
        return rows.GroupBy(m => m.PreparationEntryId.Value).ToDictionary(g => g.Key, g => g
            .GroupBy(m => m.LotId)
            .Select(l => new PreparationUsageDto
            {
                LotId = l.Key, LotNumber = l.First().Lot.LotNumber, ItemName = l.First().Lot.Item.DisplayName, ItemType = l.First().Lot.Item.FeedType, Unit = l.First().Lot.Item.Unit,
                Quantity = -l.Sum(m => m.Quantity), Cost = Math.Round(-l.Sum(m => m.Quantity * (m.UnitCost ?? 0)), 2, MidpointRounding.AwayFromZero),
            })
            .Where(u => u.Quantity != 0)
            .OrderBy(u => u.ItemName)
            .ToList());
    }

    private async Task<string> DescribeEntryAsync(PondPreparationEntry entry)
    {
        if (entry.Kind == PreparationEntryKind.Work)
        {
            return entry.Description;
        }

        var used = (await PreparationUsageAsync(new List<Guid> { entry.Id })).GetValueOrDefault(entry.Id) ?? new();
        var items = string.Join(", ", used.Select(u => $"{u.ItemName} lot {u.LotNumber} {u.Quantity:0.###} {u.Unit}"));
        var note = string.IsNullOrWhiteSpace(entry.Description) ? string.Empty : $" ({entry.Description})";
        return $"Applied: {items}{note}";
    }

    /// <summary>The round starts when its earliest entry was observed. Pass the changed entry's new time, or null when it is being removed.</summary>
    private async Task SetRoundStartAsync(PondPreparationRound round, Guid changedEntryId, DateTime? changedEntryTime)
    {
        var others = await _entries.GetAll().Where(e => e.RoundId == round.Id && e.Id != changedEntryId).Select(e => (DateTime?)e.ObservedAtUtc).ToListAsync();
        var times = others.Append(changedEntryTime).Where(t => t.HasValue).Select(t => t.Value).ToList();
        if (times.Count > 0)
        {
            round.StartedAtUtc = times.Min();
        }
    }

    private async Task<PondPreparationRound> OpenRoundForChangeAsync(PreparationChangeInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Reason))
        {
            throw new UserFriendlyException("Enter a reason.");
        }

        if (!await _ponds.GetAll().AnyAsync(p => p.Id == input.PondId))
        {
            throw new UserFriendlyException("Pond not found.");
        }

        return await _rounds.FirstOrDefaultAsync(r => r.PondId == input.PondId && r.UsedAtUtc == null)
               ?? throw new UserFriendlyException("There is no preparation in progress for this pond.");
    }

    private Task LogPreparationChangeAsync(Guid pondId, string what, string reason) =>
        _history.InsertAsync(new PondHistory
        {
            PondId = pondId, ChangeDateUtc = DateTime.UtcNow, ChangeType = PondChangeType.PreparationChange,
            Description = Truncate($"{what}. {reason.Trim()}", PondHistory.MaxDescriptionLength),
        });

    private static string Truncate(string text, int max) => text.Length > max ? text[..max] : text;

    private static bool CanPrepare(Pond pond, BatchStatus? openBatch, PondPreparationRound openRound) =>
        !pond.IsArchived
        && pond.ManualStatus == PondManualStatus.Active
        && openBatch != BatchStatus.Stocked
        && (openRound == null || openRound.PreparedAtUtc == null);

    // ---------------------------------------------------------------- prefixes

    /// <summary>The farm's pond name prefixes, active first, with the next free number for each.</summary>
    public virtual async Task<List<PondPrefixDto>> GetPrefixes()
    {
        var prefixes = await _prefixes.GetAll().AsNoTracking().OrderByDescending(x => x.IsActive).ThenBy(x => x.SortOrder).ThenBy(x => x.Name).ToListAsync();
        var usage = await _ponds.GetAll().GroupBy(p => p.PrefixId)
            .Select(g => new { PrefixId = g.Key, Count = g.Count(), Max = g.Max(p => p.Number) }).ToListAsync();
        return prefixes.Select(x =>
        {
            var u = usage.FirstOrDefault(y => y.PrefixId == x.Id);
            return new PondPrefixDto
            {
                Id = x.Id, Name = x.Name, ShortCode = x.ShortCode, SortOrder = x.SortOrder, IsActive = x.IsActive,
                PondCount = u?.Count ?? 0, NextNumber = Math.Min((u?.Max ?? 0) + 1, Pond.MaxNumber),
            };
        }).ToList();
    }

    [AbpAuthorize(PermissionNames.Ponds_Manage)]
    public virtual async Task<Guid> CreatePrefix(PondPrefixDto input)
    {
        var name = NameText.Tidy(input.Name);
        var shortCode = string.IsNullOrWhiteSpace(input.ShortCode) ? PondNaming.SuggestShortCode(name) : input.ShortCode.Trim().ToUpperInvariant();
        if (!PondNaming.IsValidShortCode(shortCode))
        {
            throw new UserFriendlyException($"The short code must be 1 to {PondNamePrefix.MaxShortCodeLength} letters A–Z, for example GP.");
        }

        await EnsureUniquePrefixNameAsync(name, null);
        if (await _prefixes.GetAll().AnyAsync(x => x.ShortCode == shortCode))
        {
            throw new UserFriendlyException($"The short code '{shortCode}' is already used by another prefix. Enter a different short code.");
        }

        var sortOrder = input.SortOrder > 0 ? input.SortOrder : (await _prefixes.GetAll().MaxAsync(x => (int?)x.SortOrder) ?? 0) + 1;
        return await _prefixes.InsertAndGetIdAsync(new PondNamePrefix { Name = name, ShortCode = shortCode, SortOrder = sortOrder, IsActive = true });
    }

    /// <summary>Renames, reorders or (de)activates a prefix. Existing pond codes never change; pond names show the new prefix name.</summary>
    [AbpAuthorize(PermissionNames.Ponds_Manage)]
    public virtual async Task UpdatePrefix(PondPrefixDto input)
    {
        var prefix = await _prefixes.GetAsync(input.Id);
        var name = NameText.Tidy(input.Name);
        await EnsureUniquePrefixNameAsync(name, prefix.Id);
        prefix.Name = name;
        prefix.SortOrder = input.SortOrder;
        prefix.IsActive = input.IsActive;
    }

    /// <summary>The prefix that names ponds of a construction type; made on first use so every farm gets it without a migration.</summary>
    private async Task<PondNamePrefix> EnsureConstructionPrefixAsync(PondConstructionType construction)
    {
        var (name, shortCode) = construction switch
        {
            PondConstructionType.Earthen => ("Earthen Pond", "EP"),
            PondConstructionType.Concrete => ("Concrete Pond", "CP"),
            _ => ("HDPE-lined Pond", "HP"),
        };

        var existing = await _prefixes.FirstOrDefaultAsync(x => x.ShortCode == shortCode);
        if (existing != null)
        {
            return existing;
        }

        await EnsureUniquePrefixNameAsync(name, null);
        var sortOrder = (await _prefixes.GetAll().MaxAsync(x => (int?)x.SortOrder) ?? 0) + 1;
        // Return the inserted entity itself: re-reading it by id can miss it (EntityNotFoundException) before the unit of work completes.
        var prefix = new PondNamePrefix { Name = name, ShortCode = shortCode, SortOrder = sortOrder, IsActive = true };
        await _prefixes.InsertAndGetIdAsync(prefix);
        return prefix;
    }

    private async Task EnsureUniquePrefixNameAsync(string name, Guid? exceptId)
    {
        var clash = await _prefixes.GetAll().Where(x => x.Name == name && x.Id != exceptId).Select(x => (bool?)x.IsActive).FirstOrDefaultAsync();
        if (clash.HasValue)
        {
            throw new UserFriendlyException(NameText.Taken("The prefix", name, !clash.Value));
        }
    }

    private async Task<int> NextNumberAsync(Guid prefixId) =>
        (await _ponds.GetAll().Where(p => p.PrefixId == prefixId).MaxAsync(p => (int?)p.Number) ?? 0) + 1;

    /// <summary>The area is length times width to two decimals when both are given; otherwise the area as entered (ponds made before length and width were asked for).</summary>
    private static decimal AreaOf(PondEditDto input) =>
        input.LengthM > 0 && input.WidthM > 0 ? Math.Round(input.LengthM.Value * input.WidthM.Value, 2, MidpointRounding.AwayFromZero) : input.AreaM2;

    private static void Apply(Pond pond, PondEditDto input)
    {
        pond.LengthM = input.LengthM;
        pond.WidthM = input.WidthM;
        pond.AreaM2 = AreaOf(input);
        pond.MaxDepthM = input.MaxDepthM;
        pond.ConstructionType = input.ConstructionType;
        pond.InletType = input.InletType;
        pond.OutletType = input.OutletType;
        pond.AerationSystem = input.AerationSystem;
        pond.FarmingSystemOverride = input.FarmingSystemOverride;
        pond.Latitude = input.Latitude;
        pond.Longitude = input.Longitude;
    }

    private static List<string> DescribeChanges(Pond p, PondEditDto i)
    {
        var list = new List<string>();
        void Check<T>(string label, T a, T b)
        {
            if (!Equals(a, b))
            {
                list.Add($"{label}: {a} → {b}");
            }
        }

        Check("Length (m)", p.LengthM, i.LengthM);
        Check("Width (m)", p.WidthM, i.WidthM);
        Check("Area (m²)", p.AreaM2, AreaOf(i));
        Check("Max depth (m)", p.MaxDepthM, i.MaxDepthM);
        Check("Construction", p.ConstructionType, i.ConstructionType);
        Check("Inlet", p.InletType, i.InletType);
        Check("Outlet", p.OutletType, i.OutletType);
        Check("Aeration", p.AerationSystem, i.AerationSystem);
        Check("Farming system", p.FarmingSystemOverride?.ToString() ?? "farm setting", i.FarmingSystemOverride?.ToString() ?? "farm setting");
        return list;
    }
}

/// <summary>Mark prepared (DEC-262): the pond, and when it was ready. Empty means now.</summary>
public class MarkPreparedInput : EntityDto<Guid>
{
    /// <summary>ISO with offset. Not in the future; not before the last preparation entry.</summary>
    public DateTime? PreparedAt { get; set; }
}
