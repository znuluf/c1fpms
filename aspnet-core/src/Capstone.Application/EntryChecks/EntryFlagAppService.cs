using Abp.Authorization;
using Abp.Dependency;
using Abp.Domain.Repositories;
using Abp.Runtime.Session;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Production;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.EntryChecks;

public class EntryFlagDto
{
    public Guid Id { get; set; }
    public EntryFlagRecord Record { get; set; }
    public Guid RecordId { get; set; }
    public Guid? BatchId { get; set; }
    public string PondCode { get; set; }
    public string BatchCode { get; set; }
    public DateOnly EntryDate { get; set; }
    public string EntryLabel { get; set; }
    public string Kind { get; set; }
    public string Message { get; set; }
    public DateTime FlaggedAtUtc { get; set; }
    public string FlaggedBy { get; set; }
    public EntryFlagStatus Status { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
    public string ResolvedBy { get; set; }
    public string Reason { get; set; }
    /// <summary>The person who saved the entry, or someone who can edit any entry, may say it is right.</summary>
    public bool CanConfirm { get; set; }
}

public class GetEntryFlagsInput
{
    public EntryFlagRecord? Record { get; set; }
    public Guid? RecordId { get; set; }
}

public class ConfirmEntryFlagInput
{
    public Guid Id { get; set; }

    /// <summary>Required; checked in Confirm so a blank reason gets a plain message.</summary>
    [StringLength(EntryFlag.MaxReasonLength)]
    public string Reason { get; set; }
}

/// <summary>
/// DEC-188: keeps the save-time checks that point at a possible mistake as flags on the entry. Each save of an entry
/// syncs its flags: a check that no longer fires is Corrected, a new one is Open, and one already confirmed with the
/// same message is not raised again. Voiding the entry closes its flags.
/// </summary>
public class EntryFlags : ITransientDependency
{
    /// <summary>The warning kinds that are a possible mistake in the entry (other warnings are reminders or alerts with their own items).</summary>
    public static readonly HashSet<string> CheckedKinds = new(StringComparer.Ordinal)
    {
        "Growth", "MortalityCount", "Feeding", "DeadAtHarvest", "CustomerWeight", "Price", "CrateTally",
    };

    private readonly IRepository<EntryFlag, Guid> _flags;
    private readonly IAbpSession _session;

    public EntryFlags(IRepository<EntryFlag, Guid> flags, IAbpSession session)
    {
        _flags = flags;
        _session = session;
    }

    public async Task SyncAsync(EntryFlagRecord record, Guid recordId, Guid? batchId, DateOnly entryDate, string label, IEnumerable<WarningDto> warnings)
    {
        var found = (warnings ?? Enumerable.Empty<WarningDto>())
            .Where(w => w != null && CheckedKinds.Contains(w.Kind) && !string.IsNullOrWhiteSpace(w.Message))
            .GroupBy(w => w.Kind)
            .Select(g => g.First())
            .ToList();
        var existing = await _flags.GetAll().Where(f => f.Record == record && f.RecordId == recordId).ToListAsync();
        var now = DateTime.UtcNow;
        label = Clip(label, EntryFlag.MaxLabelLength);

        foreach (var open in existing.Where(f => f.Status == EntryFlagStatus.Open))
        {
            var still = found.FirstOrDefault(w => w.Kind == open.Kind);
            open.EntryDate = entryDate;
            open.EntryLabel = label;
            open.BatchId = batchId;
            if (still == null)
            {
                open.Status = EntryFlagStatus.Corrected;
                open.ResolvedAtUtc = now;
                open.ResolvedByUserId = _session.UserId;
            }
            else
            {
                open.Message = Clip(still.Message, EntryFlag.MaxMessageLength);
            }
        }

        foreach (var w in found)
        {
            var message = Clip(w.Message, EntryFlag.MaxMessageLength);
            if (existing.Any(f => f.Kind == w.Kind && (f.Status == EntryFlagStatus.Open || (f.Status == EntryFlagStatus.Confirmed && f.Message == message))))
            {
                continue;
            }

            await _flags.InsertAsync(new EntryFlag
            {
                Id = Guid.NewGuid(), Record = record, RecordId = recordId, BatchId = batchId, EntryDate = entryDate, EntryLabel = label,
                Kind = w.Kind, Message = message, FlaggedAtUtc = now, FlaggedByUserId = _session.UserId, Status = EntryFlagStatus.Open,
            });
        }
    }

    /// <summary>The entry was voided: its open flags close with the void reason.</summary>
    public async Task CloseAsync(EntryFlagRecord record, Guid recordId, string reason)
    {
        var open = await _flags.GetAll().Where(f => f.Record == record && f.RecordId == recordId && f.Status == EntryFlagStatus.Open).ToListAsync();
        foreach (var f in open)
        {
            f.Status = EntryFlagStatus.Voided;
            f.ResolvedAtUtc = DateTime.UtcNow;
            f.ResolvedByUserId = _session.UserId;
            f.Reason = Clip(reason, EntryFlag.MaxReasonLength);
        }
    }

    private static string Clip(string text, int max) => text == null ? null : text.Length > max ? text[..max] : text;
}

/// <summary>DEC-188: lists and answers entry flags. Correcting is a normal save of the entry; voiding is the entry's own Void.</summary>
[AbpAuthorize]
public class EntryFlagAppService : CapstoneAppServiceBase
{
    /// <summary>The most open flags listed at once; a farm with more has a data problem the list would not help with.</summary>
    public const int MaxOpen = 200;

    private readonly IRepository<EntryFlag, Guid> _flags;
    private readonly IRepository<PondBatch, Guid> _batches;

    public EntryFlagAppService(IRepository<EntryFlag, Guid> flags, IRepository<PondBatch, Guid> batches)
    {
        _flags = flags;
        _batches = batches;
    }

    /// <summary>Open flags the person may see: logs and feedings with Logbooks, harvests with Harvests, sales with Sales.</summary>
    public virtual async Task<List<EntryFlagDto>> GetOpen()
    {
        var records = await VisibleRecordsAsync();
        var rows = await _flags.GetAll().AsNoTracking()
            .Where(f => f.Status == EntryFlagStatus.Open && records.Contains(f.Record))
            .OrderBy(f => f.EntryDate).ThenBy(f => f.FlaggedAtUtc)
            .Take(MaxOpen)
            .ToListAsync();
        return await ToDtosAsync(rows);
    }

    /// <summary>Every flag of one entry, answered or not, for the entry's page (the answers stay for audits).</summary>
    public virtual async Task<List<EntryFlagDto>> GetForRecord(GetEntryFlagsInput input)
    {
        if (!input.Record.HasValue || !input.RecordId.HasValue)
        {
            return new List<EntryFlagDto>();
        }

        var records = await VisibleRecordsAsync();
        if (!records.Contains(input.Record.Value))
        {
            return new List<EntryFlagDto>();
        }

        var rows = await _flags.GetAll().AsNoTracking()
            .Where(f => f.Record == input.Record && f.RecordId == input.RecordId)
            .OrderByDescending(f => f.FlaggedAtUtc)
            .ToListAsync();
        return await ToDtosAsync(rows);
    }

    /// <summary>"It's right": the entry stays as it is, with the reason kept.</summary>
    public virtual async Task<EntryFlagDto> Confirm(ConfirmEntryFlagInput input)
    {
        var reason = input.Reason?.Trim();
        if (string.IsNullOrEmpty(reason))
        {
            throw new UserFriendlyException("Say why the entry is right, for example \"Recounted: 1,200 dead after the storm\".");
        }

        var flag = await _flags.FirstOrDefaultAsync(f => f.Id == input.Id) ?? throw new UserFriendlyException("This check is no longer on record. Refresh the page.");
        if (flag.Status != EntryFlagStatus.Open)
        {
            throw new UserFriendlyException("This check was already answered. Refresh the page.");
        }

        if (!await CanConfirmAsync(flag))
        {
            throw new UserFriendlyException("Only the person who saved the entry, or the farm owner, can say it is right. Ask them, or correct the entry.");
        }

        flag.Status = EntryFlagStatus.Confirmed;
        flag.Reason = reason.Length > EntryFlag.MaxReasonLength ? reason[..EntryFlag.MaxReasonLength] : reason;
        flag.ResolvedAtUtc = DateTime.UtcNow;
        flag.ResolvedByUserId = AbpSession.UserId;
        await CurrentUnitOfWork.SaveChangesAsync();
        return (await ToDtosAsync(new List<EntryFlag> { flag })).Single();
    }

    private async Task<List<EntryFlagRecord>> VisibleRecordsAsync()
    {
        var list = new List<EntryFlagRecord>();
        if (await PermissionChecker.IsGrantedAsync(PermissionNames.Logs))
        {
            list.Add(EntryFlagRecord.Log);
            list.Add(EntryFlagRecord.Feeding);
        }

        if (await PermissionChecker.IsGrantedAsync(PermissionNames.Harvests))
        {
            list.Add(EntryFlagRecord.Harvest);
        }

        if (await PermissionChecker.IsGrantedAsync(PermissionNames.Sales))
        {
            list.Add(EntryFlagRecord.Sale);
        }

        return list;
    }

    private async Task<bool> CanConfirmAsync(EntryFlag flag) =>
        (flag.FlaggedByUserId.HasValue && flag.FlaggedByUserId == AbpSession.UserId)
        || await PermissionChecker.IsGrantedAsync(PermissionNames.Logs_EditAny);

    private async Task<List<EntryFlagDto>> ToDtosAsync(List<EntryFlag> rows)
    {
        var batchIds = rows.Where(r => r.BatchId.HasValue).Select(r => r.BatchId.Value).Distinct().ToList();
        var batches = batchIds.Count == 0
            ? new Dictionary<Guid, (string Pond, string Code)>()
            : (await _batches.GetAll().AsNoTracking().Where(b => batchIds.Contains(b.Id))
                .Select(b => new { b.Id, b.Pond.PondCode, b.BatchCode }).ToListAsync())
                .ToDictionary(b => b.Id, b => (Pond: b.PondCode, Code: b.BatchCode));
        var names = await GetUserNamesAsync(rows.Select(r => r.FlaggedByUserId).Concat(rows.Select(r => r.ResolvedByUserId)));
        var editAny = await PermissionChecker.IsGrantedAsync(PermissionNames.Logs_EditAny);
        return rows.Select(r => new EntryFlagDto
        {
            Id = r.Id, Record = r.Record, RecordId = r.RecordId, BatchId = r.BatchId,
            PondCode = r.BatchId.HasValue && batches.TryGetValue(r.BatchId.Value, out var b) ? b.Pond : null,
            BatchCode = r.BatchId.HasValue && batches.TryGetValue(r.BatchId.Value, out var c) ? c.Code : null,
            EntryDate = r.EntryDate, EntryLabel = r.EntryLabel, Kind = r.Kind, Message = r.Message, FlaggedAtUtc = r.FlaggedAtUtc,
            FlaggedBy = NameOf(names, r.FlaggedByUserId), Status = r.Status, ResolvedAtUtc = r.ResolvedAtUtc,
            ResolvedBy = NameOf(names, r.ResolvedByUserId), Reason = r.Reason,
            CanConfirm = r.Status == EntryFlagStatus.Open && ((r.FlaggedByUserId.HasValue && r.FlaggedByUserId == AbpSession.UserId) || editAny),
        }).ToList();
    }
}
