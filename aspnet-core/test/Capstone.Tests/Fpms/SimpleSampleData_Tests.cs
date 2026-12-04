using Abp.Events.Bus;
using Abp.Events.Bus.Entities;
using Capstone.EntityFrameworkCore.Seed.Development;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.Production.Dto;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;
using Xunit.Abstractions;

namespace Capstone.Tests.Fpms;

/// <summary>
/// The defense sample (DEC-201): USM Aqua GenSan with four earthen ponds, a closed Feb–Apr 2026 cycle, a running cycle
/// stocked 14 Sep 2026 and an early-culture pond; and Sarangani Aqualand with two concrete tanks. These tests are the
/// sample's consistency checks: the numbers reconcile, and every main page has data.
/// </summary>
public class SimpleSampleData_Tests : FpmsTestBase
{
    private readonly int _farm;
    private readonly ITestOutputHelper _output;

    public SimpleSampleData_Tests(ITestOutputHelper output)
    {
        _output = output;
        UsingDbContext(null, context =>
        {
            context.EntityChangeEventHelper = NullEntityChangeEventHelper.Instance;
            context.EventBus = NullEventBus.Instance;
            context.SuppressAutoSetTenantId = true;
            new SimpleSampleDataBuilder(context).Create();
            new SimpleSampleDataBuilder(context).Create(); // a second run adds nothing
        });
        _farm = GetTenantId(SimpleSampleDataBuilder.FarmCode);
        LoginAsTenant(SimpleSampleDataBuilder.FarmCode, "emesyu");
    }

    [Fact]
    public async Task Four_earthen_ponds_in_the_band_with_every_status()
    {
        var ponds = await Resolve<PondAppService>().GetAll(includeArchived: true);
        ponds.Select(p => p.PondCode).OrderBy(c => c).ShouldBe(new[] { "EP-01", "EP-02", "EP-03", "EP-04" });
        ponds.Single(p => p.PondCode == "EP-01").Status.ShouldBe(PondDisplayStatus.InProduction);
        ponds.Single(p => p.PondCode == "EP-02").Status.ShouldBe(PondDisplayStatus.PostHarvest); // emptied by an Emergency harvest
        ponds.Single(p => p.PondCode == "EP-03").Status.ShouldBe(PondDisplayStatus.InProduction);
        ponds.Single(p => p.PondCode == "EP-04").Status.ShouldBe(PondDisplayStatus.UnderMaintenance);

        var all = Q(c => c.Ponds.IgnoreQueryFilters().Where(p => p.TenantId == _farm).ToList());
        all.ShouldAllBe(p => p.ConstructionType == PondConstructionType.Earthen);
        var batches = Batches();
        batches.ShouldAllBe(b => b.PlCountStocked / b.PondAreaM2AtStocking >= 70m && b.PlCountStocked / b.PondAreaM2AtStocking <= 90m);
        batches.ShouldAllBe(b => b.DensityFlag == DensityFlag.Within);

        Q(c => c.Users.IgnoreQueryFilters().Count(u => u.TenantId == _farm)).ShouldBe(3); // one owner, two technicians
        var cycles = Q(c => c.ProductionCycles.IgnoreQueryFilters().Where(x => x.TenantId == _farm).ToList());
        cycles.Single(x => x.CycleCode == "2026-02-GSH-01").Status.ShouldBe(CycleStatus.Closed);
        cycles.Single(x => x.CycleCode == "2026-09-SNA-01").Status.ShouldBe(CycleStatus.Active);
        cycles.Single(x => x.CycleCode == "2026-11-RDX-01").Status.ShouldBe(CycleStatus.Active);
        batches.Count(b => b.Status == BatchStatus.Closed).ShouldBe(4);

        var settings = Q(c => c.FarmSettings.IgnoreQueryFilters().Single(s => s.Id == _farm));
        settings.DefaultHarvestTargetAbwG.ShouldBe(16m);
        settings.DefaultMaxCultureDays.ShouldBe(90);
        settings.UnsoldFollowUpDays.ShouldBe(7);
        Capstone.Farms.WaterSchedule.Read(settings.WaterScheduleJson).Select(i => i.Code).OrderBy(c => c)
            .ShouldBe(new[] { ReferenceData.ParameterCodes.DO, ReferenceData.ParameterCodes.Salinity }.OrderBy(c => c));
    }

    [Fact]
    public void Harvests_survival_dates_and_crates_reconcile()
    {
        var batches = Batches();
        var cycles = Q(c => c.ProductionCycles.IgnoreQueryFilters().Where(x => x.TenantId == _farm).ToDictionary(x => x.Id));
        var harvests = Q(c => c.Harvests.IgnoreQueryFilters().Include(h => h.Crates).Include(h => h.Disposals).Where(h => h.TenantId == _farm).ToList());
        var logs = Q(c => c.ProductionLogs.IgnoreQueryFilters().Where(l => l.TenantId == _farm && l.BatchId != null).ToList());
        var feedings = Q(c => c.FeedingSessions.IgnoreQueryFilters().Where(f => f.TenantId == _farm).ToList());
        var lines = Q(c => c.SaleLines.IgnoreQueryFilters().Where(l => l.TenantId == _farm).ToList());

        foreach (var b in batches)
        {
            var mine = harvests.Where(h => h.BatchId == b.Id).ToList();
            var pieces = mine.Sum(h => h.TotalKg * 1000m / h.AbwG.Value);
            pieces.ShouldBeLessThanOrEqualTo(b.PlCountStocked.Value, b.BatchCode);
            var survival = pieces / b.PlCountStocked.Value * 100m;
            survival.ShouldBeInRange(0m, 100m);

            // No record before stocking or after the batch (or its cycle) closed.
            var start = Local(b.StockingDate.Value.AddDays(-1));
            var end = b.ClosedAtUtc ?? cycles[b.CycleId].ClosedAtUtc ?? DateTime.UtcNow;
            logs.Where(l => l.BatchId == b.Id).ShouldAllBe(l => l.ObservedAtUtc >= start && l.ObservedAtUtc <= end, b.BatchCode);
            feedings.Where(f => f.BatchId == b.Id).ShouldAllBe(f => f.FeedDate > b.StockingDate.Value && f.FeedDate.ToDateTime(TimeOnly.MinValue) <= end, b.BatchCode);
            mine.ShouldAllBe(h => h.HarvestedAtUtc > start && h.HarvestedAtUtc <= end, b.BatchCode);
        }

        foreach (var h in harvests)
        {
            h.Crates.Sum(c => c.Kg).ShouldBe(h.TotalKg, h.LotCode);
            h.Crates.Where(c => c.GrossKg.HasValue).ShouldAllBe(c => c.GrossKg - c.TareKg == c.Kg);
            // Sold and set aside never exceed what was harvested.
            (lines.Where(l => l.HarvestId == h.Id).Sum(l => l.Kg) + h.Disposals.Sum(d => d.Kg)).ShouldBeLessThanOrEqualTo(h.TotalKg, h.LotCode);
        }

        // Every sale is ungraded and priced on the Base 10 scheme: ₱210 at 10 g, ₱5 a gram.
        lines.ShouldAllBe(l => l.PriceMethod == PriceMethod.BaseAbw && l.BasePricePerKg == 210m && l.BaseAbwG == 10m && l.StepPerG == 5m);
        lines.ShouldAllBe(l => l.PricePerKg == 210m + (l.PriceAbwG.Value - 10m) * 5m);
    }

    [Fact]
    public void Inventory_balances_are_receipts_minus_usage_plus_adjustments()
    {
        var moves = Q(c => c.StockMovements.IgnoreQueryFilters().Where(m => m.TenantId == _farm).ToList());
        var lots = Q(c => c.InventoryLots.IgnoreQueryFilters().Include(l => l.Item).Where(l => l.TenantId == _farm).ToList());
        foreach (var lot in lots)
        {
            var m = moves.Where(x => x.LotId == lot.Id).ToList();
            m.Where(x => x.Type == StockMovementType.Receipt).ShouldAllBe(x => x.Quantity > 0);
            m.Where(x => x.Type == StockMovementType.Usage).ShouldAllBe(x => x.Quantity < 0);
            var balance = m.Sum(x => x.Quantity);
            balance.ShouldBe(m.Where(x => x.Type == StockMovementType.Receipt).Sum(x => x.Quantity)
                + m.Where(x => x.Type == StockMovementType.Usage).Sum(x => x.Quantity)
                + m.Where(x => x.Type == StockMovementType.Adjustment).Sum(x => x.Quantity));
            // Only the dolomite delivered before its receipt was entered is below zero.
            if (balance < 0)
            {
                lot.LotNumber.ShouldBe("DL-261001");
            }
        }

        // Feed used = feed fed: each feeding's kg is deducted from stock.
        var fed = moves.Where(x => x.FeedingSessionId != null).Sum(x => -x.Quantity);
        fed.ShouldBeGreaterThan(0m);
        moves.Where(x => x.FeedingSessionId != null).ShouldAllBe(x => x.Type == StockMovementType.Usage && x.BatchId != null);
    }

    [Fact]
    public async Task Fcr_survival_and_margin_per_cycle_are_believable()
    {
        var comparison = await Resolve<Capstone.Reports.CycleAnalyticsAppService>().GetCycleComparison();
        foreach (var c in comparison.Cycles)
        {
            _output.WriteLine($"{c.CycleCode}: harvest {c.HarvestKg:0.0} kg, survival {c.SurvivalPct:0.0}%, FCR {c.Fcr:0.00}, ABW {c.FinalAbwG:0.0} g, revenue ₱{c.Revenue:N0}, input cost ₱{c.InputCost:N0}, margin ₱{c.Margin:N0} ({c.MarginPct:0.0}%)");
        }

        var closed = comparison.Cycles.Single(c => c.CycleCode == "2026-02-GSH-01");
        closed.Fcr.Value.ShouldBeInRange(1.2m, 1.7m);
        closed.SurvivalPct.Value.ShouldBeInRange(70m, 85m);
        closed.FinalAbwG.Value.ShouldBeInRange(15m, 19m);
        closed.Margin.ShouldBeGreaterThan(0m);
        closed.MarginPct.Value.ShouldBeInRange(5m, 40m);

        var open = await Resolve<BatchAppService>().GetAll(new GetBatchesInput { OpenOnly = true });
        foreach (var b in open)
        {
            _output.WriteLine($"{b.BatchCode} ({b.PondCode}): DOC {b.Doc}, ABW {b.CurrentAbwG:0.00} g, FCR to date {b.FcrToDate:0.00}, est. survival {b.EstimatedSurvivalPct:0.0}%");
        }

        var ep01 = open.Single(b => b.PondCode == "EP-01");
        ep01.FcrToDate.Value.ShouldBeInRange(1.2m, 1.7m);
        ep01.EstimatedSurvivalPct.Value.ShouldBeInRange(70m, 90m);
        var ep02 = Batches().Single(b => b.BatchCode == "2026-09-SNA-01-B");
        var ep02Feed = Q(c => c.StockMovements.IgnoreQueryFilters().Where(m => m.BatchId == ep02.Id && m.FeedingSessionId != null).Sum(m => -m.Quantity));
        var ep02Kg = Q(c => c.Harvests.IgnoreQueryFilters().Where(h => h.BatchId == ep02.Id).Sum(h => h.TotalKg));
        _output.WriteLine($"2026-09-SNA-01-B (EP-02, Emergency): feed {ep02Feed:0.0} kg, harvest {ep02Kg:0.0} kg, FCR {ep02Feed / ep02Kg:0.00}");
        (ep02Feed / ep02Kg).ShouldBeInRange(1.2m, 1.7m);

        foreach (var b in Batches().Where(b => b.Status == BatchStatus.Closed))
        {
            _output.WriteLine($"{b.BatchCode}: {b.TotalHarvestKg:0.0} kg, survival {b.SurvivalRatePct:0.0}%, FCR {b.FinalFcr:0.00}, ABW {b.FinalAbwG:0.0} g, DOC {b.CultureDays}");
            b.FinalFcr.Value.ShouldBeInRange(1.2m, 1.7m);
            b.SurvivalRatePct.Value.ShouldBeInRange(70m, 85m);
        }
    }

    [Fact]
    public async Task The_dashboard_has_every_alert_and_follow_up()
    {
        var dashboard = await Resolve<Capstone.Dashboard.DashboardAppService>().Get();
        dashboard.HarvestReadinessAlerts.Select(a => a.PondCode).ShouldContain("EP-01");
        dashboard.UpcomingHarvests.Select(a => a.PondCode).ShouldContain("EP-01");
        dashboard.HighMortality.ShouldContain(h => h.PondCode == "EP-01" && h.Cause == MortalityCause.WaterQuality);
        dashboard.WaterQualityAlerts.ShouldContain(a => a.PondCode == "EP-03");
        dashboard.StockAlerts.ShouldContain(a => a.Kind == "Low" && a.ItemName.Contains("N315"));
        dashboard.StockAlerts.ShouldContain(a => a.Kind == "Negative");
        dashboard.UnsoldFollowUps.ShouldNotBeEmpty();
        dashboard.DocumentAlerts.Count.ShouldBeGreaterThanOrEqualTo(2);

        // An ABW drop flagged on its entry (DEC-188), and the document notifications (one expired, one expiring).
        Q(c => c.EntryFlags.IgnoreQueryFilters().Count(f => f.TenantId == _farm && f.Status == EntryFlagStatus.Open && f.Kind == "Growth")).ShouldBe(1);
        var notifications = await Resolve<Capstone.Alerts.NotificationAppService>().GetMine(new Capstone.Alerts.GetNotificationsInput());
        notifications.ShouldContain(n => n.Type == Capstone.Alerts.FarmNotificationType.DocumentExpired);
        notifications.ShouldContain(n => n.Type == Capstone.Alerts.FarmNotificationType.DocumentExpiring);
    }

    [Fact]
    public async Task Sales_cover_cash_partial_unpaid_and_disposals()
    {
        var sales = (await Resolve<SaleAppService>().GetAll(new GetSalesInput { MaxResultCount = 100 })).Items;
        sales.Count(s => s.PaymentStatus == PaymentStatus.Partial).ShouldBe(1);
        sales.Count(s => s.PaymentStatus == PaymentStatus.Unpaid).ShouldBe(1);
        sales.Count(s => s.PaymentStatus == PaymentStatus.Paid).ShouldBeGreaterThan(10);
        (await Resolve<SaleAppService>().GetAll(new GetSalesInput { OverdueOnly = true, MaxResultCount = 100 })).Items.Count.ShouldBe(2);
        Q(c => c.Buyers.IgnoreQueryFilters().Count(b => b.TenantId == _farm)).ShouldBe(4);

        var harvests = (await Resolve<HarvestAppService>().GetList(new GetHarvestsInput { MaxResultCount = 100 })).Items;
        harvests.Count(h => h.HarvestType == HarvestType.Partial).ShouldBe(4);
        harvests.Count(h => h.HarvestType == HarvestType.Total).ShouldBe(4);
        var emergency = harvests.Single(h => h.HarvestType == HarvestType.Emergency);
        emergency.PondCode.ShouldBe("EP-02");
        emergency.ShrimpLeft.ShouldBe(false);
        emergency.SaleStatus.ShouldBe(HarvestSaleStatus.PartlySold);
        Q(c => c.HarvestDisposals.IgnoreQueryFilters().Count(d => d.TenantId == _farm && d.Reason == DisposalReason.SpoiledOrLost)).ShouldBe(1);
        Q(c => c.HarvestDisposals.IgnoreQueryFilters().Count(d => d.TenantId == _farm && d.Reason == DisposalReason.StaffOrHomeUse)).ShouldBeGreaterThan(0);
    }

    [Fact]
    public async Task Every_main_page_has_data()
    {
        (await Resolve<Capstone.Logbooks.FeedingAppService>().GetDailyStatus(new Capstone.Logbooks.Dto.GetDailyLogStatusInput())).Rows.ShouldNotBeEmpty();
        (await Resolve<InventoryAppService>().GetItems()).Count.ShouldBeGreaterThan(8);
        var hatcheries = await Resolve<Capstone.Resources.HatcheryAppService>().GetAll();
        hatcheries.Count.ShouldBe(4);
        var deliveries = (await Resolve<Capstone.Resources.FryDeliveryAppService>().GetAll(new Capstone.Resources.GetFryDeliveriesInput { MaxResultCount = 100 })).Items;
        deliveries.Count(d => d.IsStocked).ShouldBe(3);
        Q(c => c.FryDeliveries.IgnoreQueryFilters().Where(d => d.TenantId == _farm && d.PlReceived != null).ToList())
            .ShouldAllBe(d => d.CostPhp == d.PlReceived * SimpleSampleDataBuilder.FryPricePerPl && d.PlAgeDays >= 10 && d.PlAgeDays <= 20);
        Q(c => c.FryDeliveryShortfalls.IgnoreQueryFilters().Count(s => s.TenantId == _farm)).ShouldBe(2);

        var closed = CycleId("2026-02-GSH-01");
        var report = await Resolve<Capstone.Reports.CycleAnalyticsAppService>().GetCycleAnalytics(closed);
        report.Batches.Count.ShouldBe(4);
        report.Finance.Revenue.ShouldBeGreaterThan(0m);
        report.MortalityByCause.ShouldContain(c => c.Cause == (int)MortalityCause.Disease);
    }

    [Fact]
    public async Task The_second_farm_has_two_concrete_tanks_in_culture()
    {
        var farm2 = GetTenantId(SimpleSampleDataBuilder.Farm2Code);
        var tanks = Q(c => c.Ponds.IgnoreQueryFilters().Where(p => p.TenantId == farm2).ToList());
        tanks.Count.ShouldBe(2);
        tanks.ShouldAllBe(p => p.ConstructionType == PondConstructionType.Concrete);
        Q(c => c.PondBatches.IgnoreQueryFilters().Count(b => b.TenantId == farm2 && b.Status == BatchStatus.Stocked)).ShouldBe(2);
        Q(c => c.Users.IgnoreQueryFilters().Count(u => u.TenantId == farm2)).ShouldBe(2);

        LoginAsTenant(SimpleSampleDataBuilder.Farm2Code, "hilusyam");
        var open = await Resolve<BatchAppService>().GetAll(new GetBatchesInput { OpenOnly = true });
        open.Count.ShouldBe(2);
        open.ShouldAllBe(b => b.FcrToDate > 0.8m && b.FcrToDate < 1.8m);
    }

    private System.Collections.Generic.List<PondBatch> Batches() =>
        Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.TenantId == _farm).ToList());

    private static DateTime Local(DateOnly d) => DateTime.SpecifyKind(d.ToDateTime(TimeOnly.MinValue).AddHours(-8), DateTimeKind.Utc);
}
