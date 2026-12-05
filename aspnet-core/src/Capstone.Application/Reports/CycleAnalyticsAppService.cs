using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Domain;
using Capstone.Harvests;
using Capstone.Production;
using Capstone.ReferenceData;
using Capstone.Reports.Dto;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Reports;

// ---------------------------------------------------------------- DTOs (DEC-200)

/// <summary>A value at a day of culture.</summary>
public class DocPointDto
{
    public int Doc { get; set; }
    public decimal Value { get; set; }
}

/// <summary>The farm's usual results: medians over its finished pond batches outside the cycle being looked at.</summary>
public class FarmUsualDto
{
    public int BatchCount { get; set; }
    public int? CultureDays { get; set; }
    public decimal? KgPerM2 { get; set; }
    public decimal? SurvivalPct { get; set; }
    public decimal? Fcr { get; set; }
    public decimal? FinalAbwG { get; set; }
    /// <summary>Median ABW at each 10th day of culture.</summary>
    public List<DocPointDto> AbwCurve { get; set; } = new();
}

/// <summary>One week of culture (DOC 0–6 is week 1): feed per day and the tray check.</summary>
public class WeekFeedDto
{
    public int Week { get; set; }
    public decimal FeedKgPerDay { get; set; }
    /// <summary>Average % of feed left in the trays, over the feedings checked; null when none was checked.</summary>
    public decimal? TrayLeftoverPct { get; set; }
    public int FeedingsFed { get; set; }
    public int TraysChecked { get; set; }
}

public class RecordKeepingDto
{
    public int FeedingsExpected { get; set; }
    public int FeedingsLogged { get; set; }
    /// <summary>Days with a water test due under the culture plan, or tested anyway.</summary>
    public int WaterDays { get; set; }
    /// <summary>Of those, days with every scheduled test done.</summary>
    public int WaterDaysComplete { get; set; }
    public int TrayChecksExpected { get; set; }
    public int TrayChecksDone { get; set; }
    public int DaysWithGap { get; set; }
    public int Days { get; set; }
}

public class BatchSalesDto
{
    public int Harvests { get; set; }
    public decimal HarvestKg { get; set; }
    public decimal SoldKg { get; set; }
    public decimal NotSoldKg { get; set; }
    public decimal UnaccountedKg { get; set; }
    public decimal Revenue { get; set; }
    public decimal? AvgPricePerKg { get; set; }
    public List<string> Customers { get; set; } = new();
}

public class BatchAnalyticsDto
{
    public Guid BatchId { get; set; }
    public string PondCode { get; set; }
    public string BatchCode { get; set; }
    public BatchStatus Status { get; set; }
    public decimal AreaM2 { get; set; }
    public decimal? DensityPerM2 { get; set; }
    public DateOnly? StockingDate { get; set; }
    public int? CultureDays { get; set; }
    public decimal? FinalAbwG { get; set; }
    public decimal? SurvivalPct { get; set; }
    public decimal? Fcr { get; set; }
    public decimal? KgPerM2 { get; set; }
    public decimal FeedKg { get; set; }
    public decimal Revenue { get; set; }
    public decimal InputCost { get; set; }
    public decimal Margin { get; set; }
    public List<DocPointDto> Abw { get; set; } = new();
    public List<WeekFeedDto> Weeks { get; set; } = new();
    public RecordKeepingDto Records { get; set; } = new();
    public BatchSalesDto Sales { get; set; } = new();
}

public class WaterStatDto
{
    public string Code { get; set; }
    public string Name { get; set; }
    public string OptimalRange { get; set; }
    public int Readings { get; set; }
    public int InRange { get; set; }
    public int Low { get; set; }
    public int High { get; set; }
    public decimal? InRangePct { get; set; }
    /// <summary>The pond with the most readings out of range, when any.</summary>
    public string MostOutPond { get; set; }
    /// <summary>Share of low readings taken before noon, when any were low.</summary>
    public decimal? LowBeforeNoonPct { get; set; }
}

public class WaterSwingDto
{
    public string Code { get; set; }
    public string Name { get; set; }
    public string Unit { get; set; }
    public decimal? AmAvg { get; set; }
    public decimal? PmAvg { get; set; }
    /// <summary>Average of each day's afternoon minus morning, over days with both.</summary>
    public decimal? Swing { get; set; }
    public int Days { get; set; }
}

public class CauseCountDto
{
    public int Cause { get; set; }
    public long Count { get; set; }
}

/// <summary>Everything the Cycle report shows beyond the existing performance and compliance reports (DEC-200).</summary>
public class CycleAnalyticsDto
{
    public Guid CycleId { get; set; }
    public string CycleCode { get; set; }
    public CycleStatus Status { get; set; }
    public bool IsProvisional { get; set; }
    public string HatcheryName { get; set; }
    public DateOnly? StockingDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public int? CultureDays { get; set; }
    public int PondCount { get; set; }
    public decimal AreaM2 { get; set; }
    public long PlStocked { get; set; }
    public decimal HarvestKg { get; set; }
    public decimal? KgPerM2 { get; set; }
    public decimal? SurvivalPct { get; set; }
    public decimal? Fcr { get; set; }
    public decimal? FinalAbwG { get; set; }
    public decimal FeedKg { get; set; }
    public CycleFinanceFiguresDto Finance { get; set; } = new();
    public decimal? AvgPricePerKg { get; set; }
    public FarmUsualDto FarmUsual { get; set; } = new();
    public List<BatchAnalyticsDto> Batches { get; set; } = new();
    public List<WeekFeedDto> Weeks { get; set; } = new();
    public List<WaterStatDto> Water { get; set; } = new();
    public List<WaterSwingDto> Swings { get; set; } = new();
    public List<CauseCountDto> MortalityByCause { get; set; } = new();
}

public class CycleComparisonRowDto
{
    public Guid CycleId { get; set; }
    public string CycleCode { get; set; }
    public CycleStatus Status { get; set; }
    public bool IsProvisional { get; set; }
    public string HatcheryName { get; set; }
    public DateOnly? StockingDate { get; set; }
    public int? CultureDays { get; set; }
    public int PondCount { get; set; }
    public decimal? DensityPerM2 { get; set; }
    public decimal HarvestKg { get; set; }
    public decimal? KgPerM2 { get; set; }
    public decimal? SurvivalPct { get; set; }
    public decimal? Fcr { get; set; }
    public decimal? FinalAbwG { get; set; }
    public decimal Revenue { get; set; }
    public decimal InputCost { get; set; }
    public decimal Margin { get; set; }
    public decimal? MarginPct { get; set; }
    public decimal? CostPerKg { get; set; }
    public decimal? AvgPricePerKg { get; set; }
    /// <summary>Average ABW of the cycle's ponds at each 10th day of culture.</summary>
    public List<DocPointDto> AbwCurve { get; set; } = new();
}

public class CycleComparisonDto
{
    public ReportHeaderDto Header { get; set; }
    public List<CycleComparisonRowDto> Cycles { get; set; } = new();
    /// <summary>Medians over the finished cycles.</summary>
    public CycleComparisonRowDto Median { get; set; }
}

/// <summary>
/// The Cycle report's analytics and the cycles comparison (DEC-200). Read-only, worked out from the farm's records: the
/// money figures come from the Finance report (<see cref="ReportAppService.GetCycleFinance"/>) so the two always agree.
/// </summary>
[AbpAuthorize(PermissionNames.Reports)]
public class CycleAnalyticsAppService : CapstoneAppServiceBase
{
    private readonly IRepository<ProductionCycle, Guid> _cycles;
    private readonly IRepository<PondBatch, Guid> _batches;
    private readonly IRepository<FeedingSession, Guid> _sessions;
    private readonly IRepository<ProductionLog, Guid> _logs;
    private readonly IRepository<WaterQualityMeasurement, Guid> _measurements;
    private readonly IRepository<MortalityDetail, Guid> _mortality;
    private readonly IRepository<Harvest, Guid> _harvests;
    private readonly IRepository<SaleLine, Guid> _saleLines;
    private readonly IRepository<Sale, Guid> _sales;
    private readonly BatchDataLoader _loader;
    private readonly DailyLogStatusService _daily;
    private readonly WaterQualityEvaluator _waterQuality;
    private readonly ReportAppService _reports;

    public CycleAnalyticsAppService(IRepository<ProductionCycle, Guid> cycles, IRepository<PondBatch, Guid> batches, IRepository<FeedingSession, Guid> sessions,
        IRepository<ProductionLog, Guid> logs, IRepository<WaterQualityMeasurement, Guid> measurements, IRepository<MortalityDetail, Guid> mortality,
        IRepository<Harvest, Guid> harvests, IRepository<SaleLine, Guid> saleLines, IRepository<Sale, Guid> sales, BatchDataLoader loader,
        DailyLogStatusService daily, WaterQualityEvaluator waterQuality, ReportAppService reports)
    {
        _cycles = cycles;
        _batches = batches;
        _sessions = sessions;
        _logs = logs;
        _measurements = measurements;
        _mortality = mortality;
        _harvests = harvests;
        _saleLines = saleLines;
        _sales = sales;
        _loader = loader;
        _daily = daily;
        _waterQuality = waterQuality;
        _reports = reports;
    }

    private static decimal R(decimal v, int places = 2) => Math.Round(v, places, MidpointRounding.AwayFromZero);

    private static decimal? Median(IEnumerable<decimal?> values)
    {
        var list = values.Where(v => v.HasValue).Select(v => v.Value).OrderBy(v => v).ToList();
        if (list.Count == 0)
        {
            return null;
        }

        return list.Count % 2 == 1 ? list[list.Count / 2] : (list[list.Count / 2 - 1] + list[list.Count / 2]) / 2m;
    }

    /// <summary>Per batch: final figures for a closed batch, figures to date for one still in culture.</summary>
    private sealed record BatchFigures(decimal? Abw, decimal? Survival, decimal? Fcr, int? Days, decimal HarvestKg, decimal FeedKg, decimal HarvestedPieces);

    private async Task<Dictionary<Guid, BatchFigures>> FiguresAsync(List<PondBatch> batches, TimeZoneInfo zone, DateOnly today)
    {
        var facts = await _loader.LoadAsync(batches.Select(b => b.Id).ToList(), zone);
        var result = new Dictionary<Guid, BatchFigures>();
        foreach (var b in batches)
        {
            var f = facts.TryGetValue(b.Id, out var bf) ? bf : new BatchFacts();
            var ind = IndicatorCalculator.Compute(f, today);
            if (b.Status == BatchStatus.Closed)
            {
                result[b.Id] = new BatchFigures(b.FinalAbwG, b.SurvivalRatePct, b.FinalFcr, b.CultureDays, b.TotalHarvestKg ?? ind.TotalHarvestKg, b.TotalFeedKg ?? ind.CumulativeFeedKg, ind.HarvestedPieces);
            }
            else if (b.Status == BatchStatus.Harvested)
            {
                // The pond was emptied and waits for Close Batch: its figures are final.
                result[b.Id] = new BatchFigures(ind.FinalAbwG ?? ind.CurrentAbwG, ind.SurvivalRatePct ?? ind.EstimatedSurvivalPct, ind.FinalFcr ?? ind.FcrToDate,
                    ind.CultureDays ?? ind.Doc, ind.TotalHarvestKg, ind.CumulativeFeedKg, ind.HarvestedPieces);
            }
            else
            {
                // Still in culture: the figures to date, as on the batch page. A partial harvest's survival rate and FCR count
                // only the shrimp already taken out, so they are not used here.
                result[b.Id] = new BatchFigures(ind.CurrentAbwG ?? ind.LatestAbwG, ind.EstimatedSurvivalPct, ind.FcrToDate,
                    ind.Doc, ind.TotalHarvestKg, ind.CumulativeFeedKg, ind.HarvestedPieces);
            }
        }

        return result;
    }

    /// <summary>
    /// A cycle's FCR: feed over harvest for a finished cycle; for one still in culture, the ponds' FCR to date (which counts
    /// the shrimp still in the pond), weighted by feed. A running cycle's harvest-based FCR would read far too high.
    /// </summary>
    private static decimal? CycleFcr(IEnumerable<BatchFigures> batches, bool finished)
    {
        var list = batches.ToList();
        if (finished)
        {
            var harvest = list.Sum(b => b.HarvestKg);
            var feed = list.Sum(b => b.FeedKg);
            return harvest > 0 && feed > 0 ? R(feed / harvest) : null;
        }

        var withFcr = list.Where(b => b.Fcr.HasValue && b.FeedKg > 0).ToList();
        return withFcr.Count > 0 ? R(withFcr.Sum(b => b.Fcr.Value * b.FeedKg) / withFcr.Sum(b => b.FeedKg)) : null;
    }

    /// <summary>ABW samples by day of culture, from the growth samples and each harvest's sample.</summary>
    private async Task<Dictionary<Guid, List<DocPointDto>>> AbwAsync(List<PondBatch> batches, TimeZoneInfo zone)
    {
        var facts = await _loader.LoadAsync(batches.Select(b => b.Id).ToList(), zone);
        return batches.ToDictionary(b => b.Id, b =>
            (facts.TryGetValue(b.Id, out var f) ? f.GrowthSamples : new List<GrowthSampleFact>())
            .Where(g => g.AbwG.HasValue && b.StockingDate.HasValue)
            .Select(g => new DocPointDto { Doc = g.Date.DayNumber - b.StockingDate.Value.DayNumber, Value = g.AbwG.Value })
            .Concat((facts.TryGetValue(b.Id, out var hf) ? hf.Harvests : new List<HarvestFact>())
                .Where(h => h.AbwG.HasValue && b.StockingDate.HasValue)
                .Select(h => new DocPointDto { Doc = h.Date.DayNumber - b.StockingDate.Value.DayNumber, Value = h.AbwG.Value }))
            .GroupBy(p => p.Doc).Select(g => g.Last())
            .OrderBy(p => p.Doc).ToList());
    }

    /// <summary>Points at every 10th day of culture, read along each batch's samples (straight line between two samples).</summary>
    private static List<DocPointDto> Curve(IEnumerable<List<DocPointDto>> series, Func<IEnumerable<decimal>, decimal?> combine)
    {
        var lists = series.Where(s => s.Count >= 2).ToList();
        var result = new List<DocPointDto>();
        for (var doc = 10; doc <= 120; doc += 10)
        {
            var values = new List<decimal>();
            foreach (var s in lists)
            {
                var before = s.LastOrDefault(p => p.Doc <= doc);
                var after = s.FirstOrDefault(p => p.Doc >= doc);
                if (before == null || after == null)
                {
                    continue;
                }

                values.Add(after.Doc == before.Doc ? before.Value : before.Value + (after.Value - before.Value) * (doc - before.Doc) / (after.Doc - before.Doc));
            }

            var v = values.Count >= Math.Max(1, lists.Count / 3) ? combine(values) : null;
            if (v.HasValue)
            {
                result.Add(new DocPointDto { Doc = doc, Value = R(v.Value) });
            }
        }

        return result;
    }

    private async Task<FarmUsualDto> FarmUsualAsync(Guid? exceptCycleId, TimeZoneInfo zone)
    {
        var done = await _batches.GetAll().AsNoTracking().Where(b => b.Status == BatchStatus.Closed && b.CycleId != exceptCycleId && b.TotalHarvestKg > 0).ToListAsync();
        var abw = await AbwAsync(done, zone);
        return new FarmUsualDto
        {
            BatchCount = done.Count,
            CultureDays = Median(done.Select(b => (decimal?)b.CultureDays)) is { } d ? (int)Math.Round(d) : null,
            KgPerM2 = Median(done.Select(b => b.PondAreaM2AtStocking > 0 ? (decimal?)R((b.TotalHarvestKg ?? 0) / b.PondAreaM2AtStocking) : null)),
            SurvivalPct = Median(done.Select(b => b.SurvivalRatePct)),
            Fcr = Median(done.Select(b => b.FinalFcr)) is { } f ? R(f) : null,
            FinalAbwG = Median(done.Select(b => b.FinalAbwG)) is { } a ? R(a, 1) : null,
            AbwCurve = Curve(abw.Values, v => Median(v.Select(x => (decimal?)x))),
        };
    }

    // ---------------------------------------------------------------- one cycle

    public virtual async Task<CycleAnalyticsDto> GetCycleAnalytics(Guid cycleId)
    {
        var cycle = await _cycles.GetAll().AsNoTracking().Include(c => c.FryDelivery).ThenInclude(d => d.Hatchery).FirstOrDefaultAsync(c => c.Id == cycleId)
                    ?? throw new UserFriendlyException("Production cycle not found.");
        var zone = await Farm.GetTimeZoneAsync();
        var today = FarmClock.Today(zone);
        var batches = await _batches.GetAll().AsNoTracking().Include(b => b.Pond).Where(b => b.CycleId == cycleId).OrderBy(b => b.Pond.PondCode).ToListAsync();
        var ids = batches.Select(b => b.Id).ToList();
        var figures = await FiguresAsync(batches, zone, today);
        var abw = await AbwAsync(batches, zone);
        var finance = (await _reports.GetCycleFinance()).Cycles.FirstOrDefault(c => c.CycleId == cycleId) ?? new CycleFinanceRowDto();

        var dto = new CycleAnalyticsDto
        {
            CycleId = cycle.Id, CycleCode = cycle.CycleCode, Status = cycle.Status, IsProvisional = cycle.Status != CycleStatus.Closed,
            HatcheryName = cycle.FryDelivery?.Hatchery?.Name, StockingDate = batches.Min(b => b.StockingDate), PondCount = batches.Count,
            AreaM2 = batches.Sum(b => b.PondAreaM2AtStocking), PlStocked = batches.Sum(b => b.PlCountStocked ?? 0), Finance = finance,
            FarmUsual = await FarmUsualAsync(cycleId, zone),
        };

        // ---- Feeding sessions: feed per week and the tray check ----
        var sessions = await _sessions.GetAll().AsNoTracking().Where(s => ids.Contains(s.BatchId))
            .Select(s => new { s.BatchId, s.FeedDate, s.Status, s.TrayStatus, s.TrayLeftoverPct }).ToListAsync();
        var feedByDay = (await _loader.LoadAsync(ids, zone)).ToDictionary(x => x.Key, x => x.Value.Feeds);

        // ---- Harvests and sales ----
        var harvests = await _harvests.GetAll().AsNoTracking().Include(h => h.Disposals).Where(h => ids.Contains(h.BatchId)).ToListAsync();
        var harvestIds = harvests.Select(h => h.Id).ToList();
        var lines = await _saleLines.GetAll().AsNoTracking().Where(l => harvestIds.Contains(l.HarvestId)).ToListAsync();
        var saleIds = lines.Select(l => l.SaleId).Distinct().ToList();
        var sales = await _sales.GetAll().AsNoTracking().Include(s => s.Customer).Where(s => saleIds.Contains(s.Id)).ToDictionaryAsync(s => s.Id);
        lines = lines.Where(l => sales.ContainsKey(l.SaleId)).ToList();
        var batchOfHarvest = harvests.ToDictionary(h => h.Id, h => h.BatchId);

        // ---- Daily records against each batch's culture plan (DEC-198) ----
        var plan = await Farm.GetCulturePlanAsync();
        foreach (var b in batches)
        {
            var f = figures[b.Id];
            var fin = finance.Batches.FirstOrDefault(x => x.BatchId == b.Id) ?? new BatchFinanceRowDto();
            var ba = new BatchAnalyticsDto
            {
                BatchId = b.Id, PondCode = b.Pond?.PondCode, BatchCode = b.BatchCode, Status = b.Status, AreaM2 = b.PondAreaM2AtStocking, DensityPerM2 = b.StockingDensityPerM2,
                StockingDate = b.StockingDate, CultureDays = f.Days, FinalAbwG = f.Abw, SurvivalPct = f.Survival, Fcr = f.Fcr is { } fcr ? R(fcr) : null,
                KgPerM2 = b.PondAreaM2AtStocking > 0 && f.HarvestKg > 0 ? R(f.HarvestKg / b.PondAreaM2AtStocking) : null, FeedKg = R(f.FeedKg, 1),
                Revenue = fin.Revenue, InputCost = fin.DirectCost, Margin = fin.GrossMargin, Abw = abw[b.Id],
            };

            if (b.StockingDate.HasValue)
            {
                var stocked = b.StockingDate.Value;
                var own = sessions.Where(s => s.BatchId == b.Id).ToList();
                var feeds = feedByDay.TryGetValue(b.Id, out var fl) ? fl : new List<FeedFact>();
                var lastDay = new[] { own.Count > 0 ? own.Max(s => s.FeedDate) : stocked, feeds.Count > 0 ? feeds.Max(x => x.Date) : stocked }.Max();
                for (var week = 1; stocked.AddDays((week - 1) * 7) <= lastDay; week++)
                {
                    var from = stocked.AddDays((week - 1) * 7);
                    var to = from.AddDays(6);
                    var days = Math.Max(1, Math.Min(7, lastDay.DayNumber - from.DayNumber + 1));
                    var inWeek = own.Where(s => s.FeedDate >= from && s.FeedDate <= to && s.Status == FeedingStatus.Fed).ToList();
                    var trays = inWeek.Select(s => Leftover(s.TrayLeftoverPct)).Where(v => v.HasValue).Select(v => v.Value).ToList();
                    ba.Weeks.Add(new WeekFeedDto
                    {
                        Week = week, FeedKgPerDay = R(feeds.Where(x => x.Date >= from && x.Date <= to).Sum(x => x.Kg) / days, 1),
                        FeedingsFed = inWeek.Count, TraysChecked = trays.Count, TrayLeftoverPct = trays.Count > 0 ? R(trays.Average(), 1) : null,
                    });
                }

                var until = await _daily.ExpectedUntilAsync(b, today, zone);
                if (until >= stocked)
                {
                    var days = (await _daily.LoadAsync(new[] { b }, stocked, until, zone, plan))[b.Id];
                    var rk = ba.Records;
                    rk.Days = days.Count;
                    rk.FeedingsExpected = days.Sum(d => d.Feedings.Count);
                    rk.FeedingsLogged = days.Sum(d => d.Feedings.Count(c => c != DailyCellStatus.Blank));
                    rk.WaterDays = days.Count(d => d.Water != DailyCellStatus.NotRequired);
                    rk.WaterDaysComplete = days.Count(d => d.Water == DailyCellStatus.Logged);
                    var trayMissing = days.Sum(d => d.TrayMissing.Count);
                    var trayDone = own.Count(s => s.Status == FeedingStatus.Fed && s.TrayStatus != FeedingTrayStatus.NotChecked && s.FeedDate <= until);
                    rk.TrayChecksExpected = trayMissing > 0 || trayDone > 0 ? trayDone + trayMissing : 0;
                    rk.TrayChecksDone = trayDone;
                    rk.DaysWithGap = days.Count(d => d.HasBlank);
                }
            }

            var bh = harvests.Where(h => h.BatchId == b.Id).ToList();
            var bl = lines.Where(l => batchOfHarvest[l.HarvestId] == b.Id).ToList();
            var soldKg = bl.Sum(l => l.Kg);
            var notSold = bh.Sum(h => h.Disposals.Sum(d => d.Kg));
            var paidKg = bl.Sum(l => l.CustomerAcceptedKg ?? l.Kg);
            ba.Sales = new BatchSalesDto
            {
                Harvests = bh.Count, HarvestKg = bh.Sum(h => h.TotalKg), SoldKg = soldKg, NotSoldKg = notSold,
                UnaccountedKg = Math.Max(0, bh.Sum(h => h.TotalKg) - soldKg - notSold), Revenue = bl.Sum(l => l.Amount),
                AvgPricePerKg = paidKg > 0 ? R(bl.Sum(l => l.Amount) / paidKg) : null,
                Customers = bl.Select(l => sales[l.SaleId].Customer?.Name).Where(n => n != null).Distinct().OrderBy(n => n).ToList(),
            };
            dto.Batches.Add(ba);
        }

        // ---- Cycle totals ----
        dto.HarvestKg = dto.Batches.Sum(b => b.Sales.HarvestKg);
        dto.FeedKg = dto.Batches.Sum(b => b.FeedKg);
        dto.KgPerM2 = dto.AreaM2 > 0 && dto.HarvestKg > 0 ? R(dto.HarvestKg / dto.AreaM2) : null;
        dto.Fcr = CycleFcr(batches.Select(b => figures[b.Id]), !dto.IsProvisional);
        var withAbw = dto.Batches.Where(b => b.FinalAbwG.HasValue && b.Sales.HarvestKg > 0).ToList();
        dto.FinalAbwG = withAbw.Count > 0 ? R(withAbw.Sum(b => b.FinalAbwG.Value * b.Sales.HarvestKg) / withAbw.Sum(b => b.Sales.HarvestKg), 1)
            : dto.Batches.Select(b => b.FinalAbwG).Where(x => x.HasValue).DefaultIfEmpty().Average();
        var withSurvival = batches.Where(b => figures[b.Id].Survival.HasValue && b.PlCountStocked > 0).ToList();
        dto.SurvivalPct = withSurvival.Count > 0 ? R(withSurvival.Sum(b => figures[b.Id].Survival.Value * b.PlCountStocked.Value) / withSurvival.Sum(b => b.PlCountStocked.Value), 1) : null;
        dto.CultureDays = dto.Batches.Max(b => b.CultureDays);
        dto.EndDate = harvests.Count > 0 && cycle.Status == CycleStatus.Closed ? FarmClock.LocalDate(harvests.Max(h => h.HarvestedAtUtc), zone) : null;
        var allPaidKg = lines.Sum(l => l.CustomerAcceptedKg ?? l.Kg);
        dto.AvgPricePerKg = allPaidKg > 0 ? R(lines.Sum(l => l.Amount) / allPaidKg) : null;
        var weeks = dto.Batches.SelectMany(b => b.Weeks).GroupBy(w => w.Week).OrderBy(g => g.Key);
        dto.Weeks = weeks.Select(g =>
        {
            var checkedFeedings = g.Sum(w => w.TraysChecked);
            return new WeekFeedDto
            {
                Week = g.Key, FeedKgPerDay = g.Sum(w => w.FeedKgPerDay), FeedingsFed = g.Sum(w => w.FeedingsFed), TraysChecked = checkedFeedings,
                TrayLeftoverPct = checkedFeedings > 0 ? R(g.Where(w => w.TrayLeftoverPct.HasValue).Sum(w => w.TrayLeftoverPct.Value * w.TraysChecked) / checkedFeedings, 1) : null,
            };
        }).ToList();

        // ---- Water: share in range, and morning against afternoon ----
        var parameters = await _waterQuality.GetParametersAsync();
        var readings = await (from l in _logs.GetAll().AsNoTracking()
                              join m in _measurements.GetAll().AsNoTracking() on l.Id equals m.LogId
                              where ids.Contains(l.BatchId) && l.LogType == LogType.WaterQuality
                              select new { l.BatchId, l.ObservedAtUtc, m.ParameterCode, m.Value, m.IsOutOfRange, m.Side }).ToListAsync();
        var pondOf = batches.ToDictionary(b => b.Id, b => b.Pond?.PondCode);
        foreach (var g in readings.GroupBy(r => r.ParameterCode).OrderBy(g => parameters.TryGetValue(g.Key, out var p) ? p.SortOrder : 99))
        {
            var p = parameters.GetValueOrDefault(g.Key);
            var outs = g.Where(r => r.IsOutOfRange).ToList();
            var lows = outs.Where(r => r.Side == ReadingSide.Low).ToList();
            dto.Water.Add(new WaterStatDto
            {
                Code = g.Key, Name = p?.Name ?? g.Key, OptimalRange = p?.DescribeOptimalRange(), Readings = g.Count(), InRange = g.Count() - outs.Count,
                Low = lows.Count, High = outs.Count(r => r.Side == ReadingSide.High), InRangePct = R((g.Count() - outs.Count) * 100m / g.Count(), 1),
                MostOutPond = outs.Count > 0 ? pondOf.GetValueOrDefault(outs.GroupBy(r => r.BatchId).OrderByDescending(x => x.Count()).First().Key) : null,
                LowBeforeNoonPct = lows.Count > 0 ? R(lows.Count(r => TimeZoneInfo.ConvertTimeFromUtc(r.ObservedAtUtc, zone).Hour < 12) * 100m / lows.Count, 0) : null,
            });
        }

        foreach (var code in new[] { ParameterCodes.DO, ParameterCodes.PH })
        {
            var byDay = readings.Where(r => r.ParameterCode == code)
                .Select(r => new { r.BatchId, r.Value, Local = TimeZoneInfo.ConvertTimeFromUtc(r.ObservedAtUtc, zone) })
                .GroupBy(r => (r.BatchId, Day: DateOnly.FromDateTime(r.Local)))
                .Select(g => new { Am = g.Where(r => r.Local.Hour < 12).Select(r => (decimal?)r.Value).Average(), Pm = g.Where(r => r.Local.Hour >= 12).Select(r => (decimal?)r.Value).Average() })
                .ToList();
            var both = byDay.Where(d => d.Am.HasValue && d.Pm.HasValue).ToList();
            var p = parameters.GetValueOrDefault(code);
            dto.Swings.Add(new WaterSwingDto
            {
                Code = code, Name = p?.Name ?? code, Unit = p?.UnitCode, Days = both.Count,
                AmAvg = byDay.Any(d => d.Am.HasValue) ? R(byDay.Where(d => d.Am.HasValue).Average(d => d.Am.Value), 2) : null,
                PmAvg = byDay.Any(d => d.Pm.HasValue) ? R(byDay.Where(d => d.Pm.HasValue).Average(d => d.Pm.Value), 2) : null,
                Swing = both.Count > 0 ? R(both.Average(d => d.Pm.Value - d.Am.Value), 2) : null,
            });
        }

        // ---- Losses by cause ----
        dto.MortalityByCause = await (from l in _logs.GetAll().AsNoTracking()
                                      join m in _mortality.GetAll().AsNoTracking() on l.Id equals m.Id
                                      where ids.Contains(l.BatchId)
                                      group m by m.Cause into g
                                      select new CauseCountDto { Cause = (int)g.Key, Count = g.Sum(x => (long)x.Count) }).ToListAsync();
        dto.MortalityByCause = dto.MortalityByCause.OrderByDescending(c => c.Count).ToList();
        return dto;
    }

    /// <summary>A feeding's tray check as one figure: the average % left over the trays checked; null when none was.</summary>
    private static decimal? Leftover(string stored)
    {
        var values = (stored ?? "").Split(',').Select(x => int.TryParse(x.Trim(), out var v) ? (int?)v : null).Where(v => v.HasValue).Select(v => (decimal)v.Value).ToList();
        return values.Count > 0 ? values.Average() : null;
    }

    // ---------------------------------------------------------------- all cycles

    public virtual async Task<CycleComparisonDto> GetCycleComparison()
    {
        var zone = await Farm.GetTimeZoneAsync();
        var today = FarmClock.Today(zone);
        var cycles = await _cycles.GetAll().AsNoTracking().Include(c => c.FryDelivery).ThenInclude(d => d.Hatchery).ToListAsync();
        var batches = await _batches.GetAll().AsNoTracking().ToListAsync();
        var figures = await FiguresAsync(batches, zone, today);
        var abw = await AbwAsync(batches, zone);
        var finance = (await _reports.GetCycleFinance()).Cycles.ToDictionary(c => c.CycleId);
        var lines = await (from l in _saleLines.GetAll().AsNoTracking()
                           join h in _harvests.GetAll().AsNoTracking() on l.HarvestId equals h.Id
                           join s in _sales.GetAll().AsNoTracking() on l.SaleId equals s.Id
                           select new { h.BatchId, l.Kg, l.CustomerAcceptedKg, l.PricePerKg }).ToListAsync();

        var dto = new CycleComparisonDto { Header = await _reports.HeaderForAsync("All cycles") };
        foreach (var c in cycles)
        {
            var own = batches.Where(b => b.CycleId == c.Id).ToList();
            if (own.Count == 0)
            {
                continue;
            }

            var fin = finance.GetValueOrDefault(c.Id) ?? new CycleFinanceRowDto();
            var area = own.Sum(b => b.PondAreaM2AtStocking);
            var pl = own.Sum(b => b.PlCountStocked ?? 0);
            var harvestKg = own.Sum(b => figures[b.Id].HarvestKg);
            var ownIds = own.Select(b => b.Id).ToHashSet();
            var cl = lines.Where(l => ownIds.Contains(l.BatchId)).ToList();
            var paidKg = cl.Sum(l => l.CustomerAcceptedKg ?? l.Kg);
            var withAbw = own.Where(b => figures[b.Id].Abw.HasValue && figures[b.Id].HarvestKg > 0).ToList();
            var withSurvival = own.Where(b => figures[b.Id].Survival.HasValue && b.PlCountStocked > 0).ToList();
            dto.Cycles.Add(new CycleComparisonRowDto
            {
                CycleId = c.Id, CycleCode = c.CycleCode, Status = c.Status, IsProvisional = c.Status != CycleStatus.Closed, HatcheryName = c.FryDelivery?.Hatchery?.Name,
                StockingDate = own.Min(b => b.StockingDate), CultureDays = own.Max(b => figures[b.Id].Days), PondCount = own.Count,
                DensityPerM2 = area > 0 ? R(pl / area, 1) : null, HarvestKg = harvestKg, KgPerM2 = area > 0 && harvestKg > 0 ? R(harvestKg / area) : null,
                SurvivalPct = withSurvival.Count > 0 ? R(withSurvival.Sum(b => figures[b.Id].Survival.Value * b.PlCountStocked.Value) / withSurvival.Sum(b => b.PlCountStocked.Value), 1) : null,
                Fcr = CycleFcr(own.Select(b => figures[b.Id]), c.Status == CycleStatus.Closed),
                FinalAbwG = withAbw.Count > 0 ? R(withAbw.Sum(b => figures[b.Id].Abw.Value * figures[b.Id].HarvestKg) / withAbw.Sum(b => figures[b.Id].HarvestKg), 1) : null,
                // A running cycle's cost per kg divides all its costs by only the kg harvested so far: left out until it closes.
                Revenue = fin.Revenue, InputCost = fin.DirectCost, Margin = fin.GrossMargin, MarginPct = c.Status == CycleStatus.Closed ? fin.GrossMarginPct : null,
                CostPerKg = c.Status == CycleStatus.Closed ? fin.CostPerKg : null,
                AvgPricePerKg = paidKg > 0 ? R(cl.Sum(l => R((l.CustomerAcceptedKg ?? l.Kg) * l.PricePerKg)) / paidKg) : null,
                AbwCurve = Curve(own.Select(b => abw[b.Id]), v => v.Average()),
            });
        }

        dto.Cycles = dto.Cycles.OrderBy(c => c.StockingDate).ToList();
        var done = dto.Cycles.Where(c => !c.IsProvisional).ToList();
        if (done.Count > 0)
        {
            dto.Median = new CycleComparisonRowDto
            {
                CycleCode = "Median", CultureDays = Median(done.Select(c => (decimal?)c.CultureDays)) is { } d ? (int)Math.Round(d) : null,
                KgPerM2 = Median(done.Select(c => c.KgPerM2)), SurvivalPct = Median(done.Select(c => c.SurvivalPct)), Fcr = Median(done.Select(c => c.Fcr)),
                FinalAbwG = Median(done.Select(c => c.FinalAbwG)), MarginPct = Median(done.Select(c => c.MarginPct)), CostPerKg = Median(done.Select(c => c.CostPerKg)),
                AvgPricePerKg = Median(done.Select(c => c.AvgPricePerKg)),
            };
        }

        return dto;
    }
}
