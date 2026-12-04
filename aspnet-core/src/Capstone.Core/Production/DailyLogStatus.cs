using Abp.Dependency;
using Abp.Domain.Repositories;
using Capstone.Domain;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.ReferenceData;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Production;

/// <summary>A daily record slot: logged, Not fed (feeding only), or blank. Blank is neutral, never "overdue" (DEC-50).</summary>
/// <summary>
/// One daily record's state. NotRequired is water quality on a day with no reading, at a farm that does not test water
/// every day (DEC-94): shown, never a gap.
/// </summary>
public enum DailyCellStatus { Blank = 0, Logged = 1, NotFed = 2, NotRequired = 3 }

public class DailyLogDay
{
    public DateOnly Date { get; set; }

    /// <summary>
    /// One cell per feeding of the day, in order (feeding 1 first) (DEC-61): the farm's scheduled feedings, plus any
    /// feeding logged beyond the schedule.
    /// </summary>
    public List<DailyCellStatus> Feedings { get; set; } = new();

    public DailyCellStatus Water { get; set; }

    /// <summary>The scheduled parameters due that day and not measured (DEC-195): "DO", "pH (2nd reading)".</summary>
    public List<string> WaterMissing { get; set; } = new();

    /// <summary>Feedings that were fed but had no tray check, where the farm expects one (DEC-197).</summary>
    public List<int> TrayMissing { get; set; } = new();

    public int BlankFeedings => Feedings.Count(f => f == DailyCellStatus.Blank);

    public int NotFedFeedings => Feedings.Count(f => f == DailyCellStatus.NotFed);

    public bool HasBlank => BlankFeedings > 0 || Water == DailyCellStatus.Blank || TrayMissing.Count > 0;

    public string DescribeBlanks()
    {
        var missing = new List<string>();
        var blank = Feedings.Select((f, i) => (f, No: i + 1)).Where(x => x.f == DailyCellStatus.Blank).Select(x => x.No).ToList();
        if (blank.Count == 1)
        {
            missing.Add($"feeding {blank[0]}");
        }
        else if (blank.Count > 1)
        {
            missing.Add($"feedings {string.Join(", ", blank)}");
        }

        if (TrayMissing.Count == 1)
        {
            missing.Add($"tray check (feeding {TrayMissing[0]})");
        }
        else if (TrayMissing.Count > 1)
        {
            missing.Add($"tray checks (feedings {string.Join(", ", TrayMissing)})");
        }

        if (Water == DailyCellStatus.Blank) missing.Add(WaterMissing.Count > 0 ? $"water quality ({string.Join(", ", WaterMissing)})" : "water quality");
        return string.Join(", ", missing);
    }
}

/// <summary>
/// Daily log completeness (DEC-50): for each batch and farm-local day, whether each feeding and the day's water
/// quality were logged. The number of feedings a day comes from the farm's schedule (DEC-61). Also the batch's
/// last-day rule (DEC-51): no log after the Total harvest date.
/// </summary>
public class DailyLogStatusService : ITransientDependency
{
    private readonly IRepository<FeedingSession, Guid> _sessions;
    private readonly IRepository<ProductionLog, Guid> _logs;
    private readonly IRepository<Harvest, Guid> _harvests;
    private readonly IRepository<BatchFailure, Guid> _failures;
    private readonly IRepository<WaterQualityMeasurement, Guid> _measurements;
    private readonly IRepository<BatchCulturePlan, Guid> _plans;

    public DailyLogStatusService(IRepository<FeedingSession, Guid> sessions, IRepository<ProductionLog, Guid> logs, IRepository<Harvest, Guid> harvests,
        IRepository<BatchFailure, Guid> failures, IRepository<WaterQualityMeasurement, Guid> measurements, IRepository<BatchCulturePlan, Guid> plans)
    {
        _plans = plans;
        _sessions = sessions;
        _logs = logs;
        _harvests = harvests;
        _failures = failures;
        _measurements = measurements;
    }

    /// <summary>
    /// Days from..to (inclusive) for each batch. Days before a batch's stocking date are left out. Water quality follows the
    /// farm's schedule (DEC-195, DEC-196): from the stocking day (DOC 0), each parameter needs so many readings in each
    /// DOC period (a day, a week from DOC 0 to 6, ...). A day is missing a parameter when the readings still needed in its period, counting
    /// readings up to that day, are as many as the period's days left including that day: the last day it could be kept.
    /// Each day is judged by the batch's culture plan in effect that day (DEC-198); a batch with no plan uses
    /// <paramref name="farmPlan"/>, the farm's current settings.
    /// </summary>
    public async Task<Dictionary<Guid, List<DailyLogDay>>> LoadAsync(IReadOnlyCollection<PondBatch> batches, DateOnly from, DateOnly to, TimeZoneInfo zone,
        CulturePlan farmPlan)
    {
        var ids = batches.Select(b => b.Id).ToList();
        var versions = (await _plans.GetAll().AsNoTracking().Where(p => ids.Contains(p.BatchId)).ToListAsync())
            .GroupBy(p => p.BatchId).ToDictionary(g => g.Key, g => (IReadOnlyList<BatchCulturePlan>)g.OrderBy(p => p.EffectiveFrom).ToList());
        var planCache = new Dictionary<(Guid, DateOnly), CulturePlan>();
        CulturePlan PlanOn(Guid batchId, DateOnly day)
        {
            if (!planCache.TryGetValue((batchId, day), out var plan))
            {
                plan = CulturePlan.On(versions.GetValueOrDefault(batchId), day, farmPlan);
                planCache[(batchId, day)] = plan;
            }

            return plan;
        }

        var allSchedules = versions.Values.SelectMany(v => v).Select(v => Farms.WaterSchedule.Read(v.WaterScheduleJson)).Append(farmPlan.WaterSchedule).ToList();
        var sessions = await _sessions.GetAll().AsNoTracking()
            .Where(s => ids.Contains(s.BatchId) && s.FeedDate >= from && s.FeedDate <= to)
            .Select(s => new { s.BatchId, s.FeedDate, s.Session, s.Status, s.TrayStatus }).ToListAsync();
        var fromUtc = FarmClock.StartOfDayUtc(from, zone);
        var toUtc = FarmClock.StartOfDayUtc(to.AddDays(1), zone);
        var water = await _logs.GetAll().AsNoTracking()
            .Where(l => ids.Contains(l.BatchId) && (l.LogType == LogType.WaterQuality || l.LogType == LogType.PreStockingWaterQuality)
                        && l.ObservedAtUtc >= fromUtc && l.ObservedAtUtc < toUtc)
            .Select(l => new { l.BatchId, l.ObservedAtUtc }).ToListAsync();
        var waterDays = water.Select(w => (w.BatchId, Day: FarmClock.LocalDate(w.ObservedAtUtc, zone))).ToHashSet();

        // Readings per parameter and day, from far enough back to see the longest interval.
        var reach = allSchedules.SelectMany(x => x).Select(i => i.PeriodDays - 1).DefaultIfEmpty(0).Max();
        var readFromUtc = FarmClock.StartOfDayUtc(from.AddDays(-reach), zone);
        var codes = allSchedules.SelectMany(x => x).Select(i => i.Code).Distinct().ToList();
        var measured = codes.Count == 0 ? new List<(Guid BatchId, DateOnly Day, string Code, Guid LogId)>()
            : (await (from l in _logs.GetAll().AsNoTracking()
                      join m in _measurements.GetAll().AsNoTracking() on l.Id equals m.LogId
                      where ids.Contains(l.BatchId) && (l.LogType == LogType.WaterQuality || l.LogType == LogType.PreStockingWaterQuality)
                            && codes.Contains(m.ParameterCode) && l.ObservedAtUtc >= readFromUtc && l.ObservedAtUtc < toUtc
                      select new { l.BatchId, l.ObservedAtUtc, m.ParameterCode, l.Id }).ToListAsync())
                .Select(x => (x.BatchId, Day: FarmClock.LocalDate(x.ObservedAtUtc, zone), Code: x.ParameterCode, LogId: x.Id)).ToList();
        var readingsOn = measured.GroupBy(x => (x.BatchId, x.Day, x.Code)).ToDictionary(g => g.Key, g => g.Select(x => x.LogId).Distinct().Count());

        List<string> MissingWater(Guid batchId, DateOnly start, DateOnly day)
        {
            var missing = new List<string>();
            var doc = day.DayNumber - start.DayNumber;
            if (doc < 0)
            {
                return missing; // the schedule starts on the stocking day (DOC 0)
            }

            foreach (var item in PlanOn(batchId, day).WaterSchedule)
            {
                var name = WaterSchedule.ShortName(item.Code);
                var (first, last) = WaterSchedule.PeriodOf(doc, item.PeriodDays);
                var got = 0;
                for (var d = first; d <= doc; d++)
                {
                    got += readingsOn.TryGetValue((batchId, start.AddDays(d), item.Code), out var c) ? c : 0;
                }

                var needed = item.Times - got;
                if (needed <= 0 || needed < last - doc + 1)
                {
                    continue; // done, or still time left in the period
                }

                if (item.PeriodDays == 1)
                {
                    missing.Add(item.Times == 1 ? name : got > 0 ? $"{name} ({Ordinal(got + 1)} reading)" : $"{name} ({item.Times} readings)");
                }
                else
                {
                    var when = item.PeriodDays == 7 ? $"week {first / 7 + 1}, DOC {first}–{last}" : $"DOC {first}–{last}";
                    missing.Add(item.Times == 1 ? $"{name} ({when})" : $"{name} ({needed} more, {when})");
                }
            }

            return missing;
        }

        static string Ordinal(int n) => n switch { 1 => "1st", 2 => "2nd", 3 => "3rd", _ => $"{n}th" };

        var byDay = sessions.ToLookup(x => (x.BatchId, x.FeedDate));
        List<DailyCellStatus> FeedCells(Guid batchId, DateOnly day)
        {
            var logged = byDay[(batchId, day)].ToList();
            var planned = PlanOn(batchId, day).FeedingsPerDay;
            var count = Math.Max(planned, logged.Count == 0 ? 0 : logged.Max(x => x.Session));
            return Enumerable.Range(1, count).Select(n =>
            {
                var s = logged.FirstOrDefault(x => x.Session == n);
                // DEC-206: a number beyond the plan with nothing saved sits between extra feedings; it was never due.
                if (s == null && n > planned)
                {
                    return DailyCellStatus.NotRequired;
                }

                return s == null ? DailyCellStatus.Blank : s.Status == FeedingStatus.NotFed ? DailyCellStatus.NotFed : DailyCellStatus.Logged;
            }).ToList();
        }

        // DEC-197: with trays checked after every feeding, a feeding that was fed with no tray reading.
        List<int> TrayGaps(Guid batchId, DateOnly day) => !PlanOn(batchId, day).TrayCheckEveryFeeding ? new List<int>()
            : byDay[(batchId, day)].Where(x => x.Status == FeedingStatus.Fed && x.TrayStatus == FeedingTrayStatus.NotChecked)
                .Select(x => x.Session).OrderBy(n => n).ToList();

        var result = new Dictionary<Guid, List<DailyLogDay>>();
        foreach (var b in batches)
        {
            var start = b.StockingDate.HasValue && b.StockingDate.Value > from ? b.StockingDate.Value : from;
            var stocked = b.StockingDate ?? start;
            var days = new List<DailyLogDay>();
            for (var d = start; d <= to; d = d.AddDays(1))
            {
                var missing = MissingWater(b.Id, stocked, d);
                days.Add(new DailyLogDay
                {
                    Date = d,
                    Feedings = FeedCells(b.Id, d),
                    Water = missing.Count > 0 ? DailyCellStatus.Blank : waterDays.Contains((b.Id, d)) ? DailyCellStatus.Logged : DailyCellStatus.NotRequired,
                    WaterMissing = missing,
                    TrayMissing = TrayGaps(b.Id, d),
                });
            }

            result[b.Id] = days;
        }

        return result;
    }

    /// <summary>
    /// The farm-local date of the batch's Total (Final) harvest, after which logs and feeding are rejected (DEC-51).
    /// Null when there is none, or when the batch is Failed (salvage records are exempt).
    /// </summary>
    public async Task<DateOnly?> LastLogDateAsync(PondBatch batch, TimeZoneInfo zone)
    {
        // The legacy salvage exemption belongs to an actual historical incident record, not the enum value alone.
        if (batch.Status == BatchStatus.Failed && await _failures.GetAll().AsNoTracking().AnyAsync(f => f.BatchId == batch.Id))
        {
            return null;
        }

        var final = await _harvests.GetAll().AsNoTracking()
            .Where(h => h.BatchId == batch.Id)
            .Where(Harvest.EmptiesPondExpression)
            .OrderByDescending(h => h.HarvestedAtUtc).Select(h => (DateTime?)h.HarvestedAtUtc).FirstOrDefaultAsync();
        return final.HasValue ? FarmClock.LocalDate(final.Value, zone) : null;
    }

    /// <summary>The last day a batch's daily records are expected: its final harvest date, its failure date, or today.</summary>
    public async Task<DateOnly> ExpectedUntilAsync(PondBatch batch, DateOnly today, TimeZoneInfo zone)
    {
        var failure = await _failures.GetAll().AsNoTracking().Where(f => f.BatchId == batch.Id).Select(f => (DateOnly?)f.FailedOn).FirstOrDefaultAsync();
        if (failure.HasValue)
        {
            return failure.Value < today ? failure.Value : today;
        }

        var final = await _harvests.GetAll().AsNoTracking()
            .Where(h => h.BatchId == batch.Id)
            .Where(Harvest.EmptiesPondExpression)
            .OrderByDescending(h => h.HarvestedAtUtc).Select(h => (DateTime?)h.HarvestedAtUtc).FirstOrDefaultAsync();
        var finalDay = final.HasValue ? FarmClock.LocalDate(final.Value, zone) : (DateOnly?)null;
        return finalDay.HasValue && finalDay.Value < today ? finalDay.Value : today;
    }
}
