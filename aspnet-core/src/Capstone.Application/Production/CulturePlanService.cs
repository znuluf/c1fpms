using Abp.Dependency;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Farms;
using Capstone.ReferenceData;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Production;

/// <summary>A culture plan as entered (DEC-198): feeding times, the tray-check switch and the water test schedule.</summary>
public class CulturePlanDto
{
    [StringLength(FeedingSchedule.MaxTimesLength)] public string FeedingTimes { get; set; }
    public bool TrayCheckEveryFeeding { get; set; }
    public List<WaterScheduleItemDto> WaterSchedule { get; set; } = new();
}

/// <summary>One version of a batch's culture plan, from the day it applies.</summary>
public class CulturePlanVersionDto : CulturePlanDto
{
    public Guid Id { get; set; }
    public DateOnly EffectiveFrom { get; set; }
    public string Reason { get; set; }
    public string ChangedBy { get; set; }
    public DateTime ChangedAtUtc { get; set; }
}

/// <summary>
/// Reads, checks and changes batch culture plans (DEC-198). A plan is copied from Farm settings at stocking. A change
/// applies from a day on or after today, so days already past keep the plan they were recorded under.
/// </summary>
public class CulturePlanService : ITransientDependency
{
    private readonly IRepository<BatchCulturePlan, Guid> _plans;
    private readonly IRepository<ParameterDefinition, string> _parameters;
    private readonly FarmContext _farm;

    public CulturePlanService(IRepository<BatchCulturePlan, Guid> plans, IRepository<ParameterDefinition, string> parameters, FarmContext farm)
    {
        _plans = plans;
        _parameters = parameters;
        _farm = farm;
    }

    public static CulturePlanDto ToDto(CulturePlan p) => new()
    {
        FeedingTimes = FeedingSchedule.Format(p.FeedingTimes),
        TrayCheckEveryFeeding = p.TrayCheckEveryFeeding,
        WaterSchedule = p.WaterSchedule.Select(i => new WaterScheduleItemDto { Code = i.Code, Times = i.Times, PeriodDays = i.PeriodDays }).ToList(),
    };

    /// <summary>The water parameters a schedule can name.</summary>
    public async Task<List<WaterParameterOptionDto>> ParametersAsync() =>
        await _parameters.GetAll().AsNoTracking().Where(p => p.IsActive).OrderBy(p => p.SortOrder)
            .Select(p => new WaterParameterOptionDto { Code = p.Id, Name = p.Name, Unit = p.UnitCode, GuidanceFrequency = p.GuidanceFrequency }).ToListAsync();

    /// <summary>Checks a water schedule and returns it as stored items. <paramref name="who"/> starts each message ("HP-01: ").</summary>
    public async Task<List<WaterScheduleItem>> CheckScheduleAsync(IEnumerable<WaterScheduleItemDto> input, string who = "")
    {
        var schedule = (input ?? Enumerable.Empty<WaterScheduleItemDto>()).ToList();
        var known = (await _parameters.GetAll().AsNoTracking().Where(p => p.IsActive).Select(p => p.Id).ToListAsync()).ToHashSet();
        if (schedule.Any(i => !known.Contains(i.Code)))
            throw new UserFriendlyException($"{who}The water schedule names a parameter that is not in use. Reload the page and choose again.");
        if (schedule.Select(i => i.Code).Distinct().Count() != schedule.Count)
            throw new UserFriendlyException($"{who}Each water parameter can be scheduled once.");
        if (schedule.Any(i => !WaterSchedule.IsValid(i.Times, i.PeriodDays)))
            throw new UserFriendlyException($"{who}Check the water test schedule: a parameter is tested 1 to {WaterSchedule.MaxTimesPerDay} times a day, or at most once a day over a week or longer.");
        return schedule.Select(i => new WaterScheduleItem { Code = i.Code, Times = i.Times, PeriodDays = i.PeriodDays }).ToList();
    }

    /// <summary>Checks a plan as entered; a missing plan is the farm's settings.</summary>
    public async Task<CulturePlan> CheckAsync(CulturePlanDto input, string who = "")
    {
        if (input == null)
        {
            return await _farm.GetCulturePlanAsync();
        }

        List<string> times;
        try
        {
            times = FeedingSchedule.Parse(input.FeedingTimes);
        }
        catch (UserFriendlyException e)
        {
            throw new UserFriendlyException(who + e.Message);
        }

        return new CulturePlan { FeedingTimes = times, TrayCheckEveryFeeding = input.TrayCheckEveryFeeding, WaterSchedule = await CheckScheduleAsync(input.WaterSchedule, who) };
    }

    public async Task<List<BatchCulturePlan>> VersionsAsync(Guid batchId) =>
        await _plans.GetAll().AsNoTracking().Where(p => p.BatchId == batchId).OrderBy(p => p.EffectiveFrom).ToListAsync();

    /// <summary>The plan a batch follows on a day; a batch stocked before DEC-198 has none and follows Farm settings.</summary>
    public async Task<CulturePlan> PlanOnAsync(Guid batchId, DateOnly day) =>
        CulturePlan.On(await VersionsAsync(batchId), day, await _farm.GetCulturePlanAsync());

    /// <summary>The plans of several batches on one day.</summary>
    public async Task<Dictionary<Guid, CulturePlan>> PlansOnAsync(IReadOnlyCollection<Guid> batchIds, DateOnly day)
    {
        var farm = await _farm.GetCulturePlanAsync();
        var versions = (await _plans.GetAll().AsNoTracking().Where(p => batchIds.Contains(p.BatchId)).ToListAsync())
            .GroupBy(p => p.BatchId).ToDictionary(g => g.Key, g => (IReadOnlyList<BatchCulturePlan>)g.ToList());
        return batchIds.Distinct().ToDictionary(id => id, id => CulturePlan.On(versions.GetValueOrDefault(id), day, farm));
    }

    /// <summary>
    /// Before Farm settings change, every batch that has no plan of its own (stocked before DEC-198) gets the plan it has
    /// followed so far, from its stocking day, so the change does not rewrite its past days.
    /// </summary>
    public async Task KeepPastPlansAsync(IQueryable<PondBatch> batches, CulturePlan pastPlan)
    {
        var planned = _plans.GetAll().Select(p => p.BatchId);
        var unplanned = await batches.Where(b => b.StockingDate != null && !planned.Contains(b.Id)).Select(b => new { b.Id, b.StockingDate }).ToListAsync();
        foreach (var b in unplanned)
        {
            await SetAtStockingAsync(b.Id, b.StockingDate.Value, pastPlan);
        }
    }

    /// <summary>The plan saved with a batch at stocking.</summary>
    public async Task SetAtStockingAsync(Guid batchId, DateOnly stockingDate, CulturePlan plan) =>
        await _plans.InsertAsync(Row(batchId, stockingDate, plan, null));

    /// <summary>
    /// Changes a batch's plan from a day on (DEC-198). Days before it keep their plan. A batch with no plan yet first
    /// gets the farm's current plan from its stocking day, so its past is kept as it was shown. A later change already
    /// set is replaced. Returns false when the plan in effect from that day is already this one.
    /// </summary>
    /// <param name="pastPlan">What a batch with no plan followed until now; the farm's current settings when not given.</param>
    public async Task<bool> ChangeAsync(PondBatch batch, DateOnly effectiveFrom, CulturePlan plan, string reason, CulturePlan pastPlan = null)
    {
        var stocked = batch.StockingDate ?? effectiveFrom;
        var versions = await _plans.GetAll().Where(p => p.BatchId == batch.Id).OrderBy(p => p.EffectiveFrom).ToListAsync();
        if (versions.Count == 0)
        {
            var farm = pastPlan ?? await _farm.GetCulturePlanAsync();
            if (effectiveFrom <= stocked)
            {
                await _plans.InsertAsync(Row(batch.Id, stocked, plan, reason));
                return true;
            }

            await _plans.InsertAsync(Row(batch.Id, stocked, farm, null));
            if (plan.SameAs(farm))
            {
                return false;
            }

            await _plans.InsertAsync(Row(batch.Id, effectiveFrom, plan, reason));
            return true;
        }

        var changed = false;
        foreach (var later in versions.Where(v => v.EffectiveFrom > effectiveFrom))
        {
            await _plans.DeleteAsync(later);
            changed = true;
        }

        var before = versions.Where(v => v.EffectiveFrom < effectiveFrom).OrderByDescending(v => v.EffectiveFrom).FirstOrDefault();
        var same = versions.FirstOrDefault(v => v.EffectiveFrom == effectiveFrom);
        if (before != null && CulturePlan.From(before).SameAs(plan))
        {
            // The plan already in effect: a change set for this day is withdrawn.
            if (same != null)
            {
                await _plans.DeleteAsync(same);
            }

            return changed || same != null;
        }

        if (same != null)
        {
            if (CulturePlan.From(same).SameAs(plan))
            {
                return changed;
            }

            Fill(same, plan);
            same.Reason = string.IsNullOrWhiteSpace(reason) ? same.Reason : reason.Trim();
            return true;
        }

        await _plans.InsertAsync(Row(batch.Id, effectiveFrom, plan, reason));
        return true;
    }

    private BatchCulturePlan Row(Guid batchId, DateOnly from, CulturePlan plan, string reason)
    {
        var row = new BatchCulturePlan { BatchId = batchId, EffectiveFrom = from, TenantId = _farm.TenantId, Reason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim() };
        Fill(row, plan);
        return row;
    }

    private static void Fill(BatchCulturePlan row, CulturePlan plan)
    {
        row.FeedingTimes = FeedingSchedule.Format(plan.FeedingTimes);
        row.TrayCheckEveryFeeding = plan.TrayCheckEveryFeeding;
        row.WaterScheduleJson = WaterSchedule.Write(plan.WaterSchedule);
    }
}
