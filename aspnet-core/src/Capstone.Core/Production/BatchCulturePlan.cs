using Capstone.Domain;
using Capstone.Farms;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Capstone.Production;

/// <summary>
/// What a batch's daily records expect (DEC-198): its feeding times, whether trays are checked after every feeding, and
/// its water test schedule. Copied from Farm settings at stocking. A change applies from <see cref="EffectiveFrom"/>
/// onward and never to earlier days, so a later settings change does not rewrite what a past day expected. The plan
/// for a day is the latest row whose EffectiveFrom is on or before it.
/// </summary>
public class BatchCulturePlan : FarmEntity
{
    public const int MaxReasonLength = 300;

    public Guid BatchId { get; set; }

    /// <summary>The first farm-local day this plan applies to.</summary>
    public DateOnly EffectiveFrom { get; set; }

    /// <summary>The batch's feeding times, "06:00,10:00" (DEC-61).</summary>
    public string FeedingTimes { get; set; } = FeedingSchedule.DefaultTimes;

    /// <summary>A feeding fed without a tray check is a gap (DEC-197).</summary>
    public bool TrayCheckEveryFeeding { get; set; }

    /// <summary>The water test schedule, a JSON list of WaterScheduleItem (DEC-195, DEC-196).</summary>
    public string WaterScheduleJson { get; set; } = "[]";

    /// <summary>Why the plan changed, for a change after stocking; null for the plan set at stocking.</summary>
    public string Reason { get; set; }
}

/// <summary>A culture plan as the daily records read it.</summary>
public class CulturePlan
{
    public List<string> FeedingTimes { get; set; } = new();
    public bool TrayCheckEveryFeeding { get; set; }
    public List<WaterScheduleItem> WaterSchedule { get; set; } = new();

    public int FeedingsPerDay => Math.Max(FeedingTimes.Count, 1);

    public static CulturePlan From(BatchCulturePlan p) => new()
    {
        FeedingTimes = FeedingSchedule.Times(p.FeedingTimes),
        TrayCheckEveryFeeding = p.TrayCheckEveryFeeding,
        WaterSchedule = Farms.WaterSchedule.Read(p.WaterScheduleJson),
    };

    public static CulturePlan From(FarmSettings s) => new()
    {
        FeedingTimes = FeedingSchedule.Times(s.FeedingTimes),
        TrayCheckEveryFeeding = s.TrayCheckEveryFeeding,
        WaterSchedule = Farms.WaterSchedule.Read(s.WaterScheduleJson),
    };

    /// <summary>Whether two plans expect the same records.</summary>
    public bool SameAs(CulturePlan other) =>
        other != null && FeedingTimes.SequenceEqual(other.FeedingTimes) && TrayCheckEveryFeeding == other.TrayCheckEveryFeeding
        && Farms.WaterSchedule.Write(WaterSchedule.OrderBy(i => i.Code)) == Farms.WaterSchedule.Write(other.WaterSchedule.OrderBy(i => i.Code));

    /// <summary>The plan in effect on a day: the latest version from on or before it, else the earliest, else the fallback.</summary>
    public static CulturePlan On(IReadOnlyList<BatchCulturePlan> versions, DateOnly day, CulturePlan fallback)
    {
        if (versions == null || versions.Count == 0)
        {
            return fallback;
        }

        var v = versions.Where(x => x.EffectiveFrom <= day).OrderByDescending(x => x.EffectiveFrom).FirstOrDefault()
                ?? versions.OrderBy(x => x.EffectiveFrom).First();
        return From(v);
    }
}
