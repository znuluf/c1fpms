using Abp.Events.Bus;
using Abp.Events.Bus.Entities;
using Capstone.EntityFrameworkCore.Seed.Development;
using Capstone.Harvests;
using Capstone.Sales;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.Production.Dto;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>The small Codespace sample farm (FPMS_Simple): a closed intensive cycle in three ponds, one per construction type, and a running one.</summary>
public class SimpleSampleData_Tests : FpmsTestBase
{
    private readonly int _farm;

    public SimpleSampleData_Tests()
    {
        UsingDbContext(null, context =>
        {
            context.EntityChangeEventHelper = NullEntityChangeEventHelper.Instance;
            context.EventBus = NullEventBus.Instance;
            context.SuppressAutoSetTenantId = true;
            new SimpleSampleDataBuilder(context).Create();
            new SimpleSampleDataBuilder(context).Create(); // a second run adds nothing
        });
        _farm = GetTenantId(SimpleSampleDataBuilder.FarmCode);
        LoginAsTenant(SimpleSampleDataBuilder.FarmCode, "arkabubba");
    }

    [Fact]
    public async Task A_closed_and_a_running_intensive_cycle()
    {
        var ponds = await Resolve<PondAppService>().GetAll(includeArchived: true);
        ponds.Select(p => p.PondCode).OrderBy(c => c).ShouldBe(new[] { "CP-01", "CP-02", "EP-01", "EP-02", "HP-01", "HP-02" });
        ponds.Where(p => p.PondCode.EndsWith("-01")).ShouldAllBe(p => p.Status == PondDisplayStatus.InProduction);
        ponds.Where(p => p.PondCode is "EP-02" or "HP-02").ShouldAllBe(p => p.Status == PondDisplayStatus.Prepared);
        ponds.Single(p => p.PondCode == "CP-02").Status.ShouldBe(PondDisplayStatus.PostHarvest); // emptied by an Emergency harvest

        // A received delivery not stocked yet, ready for "Stock a batch".
        var waiting = Q(c => c.FryDeliveries.IgnoreQueryFilters().Where(d => d.TenantId == _farm && d.FryReceiptNo != null && d.FryReceiptNo.StartsWith("RDX-") && d.PlReceived != null).ToList());
        waiting.Count.ShouldBe(1);
        Q(c => c.ProductionCycles.IgnoreQueryFilters().Any(x => x.FryDeliveryId == waiting[0].Id)).ShouldBeFalse();

        var cycles = Q(c => c.ProductionCycles.IgnoreQueryFilters().Where(x => x.TenantId == _farm).ToList());
        cycles.Single(x => x.CycleCode == "2026-02-GSH-01").Status.ShouldBe(CycleStatus.Closed);
        cycles.Single(x => x.CycleCode == "2026-09-SNA-01").Status.ShouldBe(CycleStatus.Active);

        var batches = Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.TenantId == _farm).ToList());
        // DEC-200: four earlier cycles of three ponds each, all closed, before the 2026 cycles.
        batches.Count.ShouldBe(19);
        batches.Count(b => b.Status == BatchStatus.Stocked).ShouldBe(3);
        batches.Count(b => b.Status == BatchStatus.Harvested).ShouldBe(1);
        batches.Count(b => b.Status == BatchStatus.Closed).ShouldBe(15);
        batches.Where(b => b.Status == BatchStatus.Closed).ShouldAllBe(b => b.CultureDays > 0 && b.TotalHarvestKg > 0 && b.FinalFcr > 0);
        batches.Where(b => b.BatchCode.StartsWith("2026-02-GSH-01")).ShouldAllBe(b => b.CultureDays == 75);
        cycles.Count(x => x.Status == CycleStatus.Closed).ShouldBe(5);
        batches.ShouldAllBe(b => b.FarmingSystemAtStocking == FarmingSystem.Intensive && b.DensityFlag == DensityFlag.Within);

        Q(c => c.Users.IgnoreQueryFilters().Count(u => u.TenantId == _farm)).ShouldBe(4); // two owners, two technicians
        // 40 from the earlier cycles (two per harvest), six from the 2026 closed cycle and eight from the running cycle's harvests, one of them voided.
        Q(c => c.Sales.IgnoreQueryFilters().Count(s => s.TenantId == _farm)).ShouldBe(54);
        // Q runs as the host, so the tenant filter is ignored and the void (soft delete) is checked by hand.
        Q(c => c.Sales.IgnoreQueryFilters().Count(s => s.TenantId == _farm && !s.IsDeleted)).ShouldBe(53);
        Q(c => c.Customers.IgnoreQueryFilters().Count(b => b.TenantId == _farm)).ShouldBe(3);
        var hatcheries = Q(c => c.HatcherySources.IgnoreQueryFilters().Where(h => h.TenantId == _farm).ToList());
        hatcheries.Count.ShouldBe(3);
        hatcheries.ShouldAllBe(h => h.AccreditationStatus == Capstone.Resources.AccreditationStatus.Accredited);
        Q(c => c.ComplianceDocuments.IgnoreQueryFilters().Count(d => d.TenantId == _farm)).ShouldBe(6);
    }

    // ---------------------------------------------------------------- DEC-131: every delivery step is in the sample
    [Fact]
    public async Task Every_delivery_step_is_in_the_sample_and_each_takes_only_its_next_steps()
    {
        var service = Resolve<Capstone.Resources.FryDeliveryAppService>();
        var all = (await service.GetAll(new Capstone.Resources.GetFryDeliveriesInput { MaxResultCount = 100 })).Items;
        all.Count(d => d.IsStocked).ShouldBe(6); // four earlier cycles (DEC-200), the 2026 closed and the running cycle
        var gate = all.Single(d => d.Status == Capstone.Resources.FryDeliveryStatus.Received && !d.IsStocked);
        // Two orders (DEC-180: no In transit step): one due in six days, one due today.
        var orders = all.Where(d => d.Status == Capstone.Resources.FryDeliveryStatus.Ordered).ToList();
        orders.Count.ShouldBe(2);
        var order = orders.Single(d => d.PlOrdered == 250000);
        var transit = orders.Single(d => d.PlOrdered == 180000);
        var cancelled = all.Single(d => d.Status == Capstone.Resources.FryDeliveryStatus.Cancelled);
        var rejected = all.Single(d => d.Status == Capstone.Resources.FryDeliveryStatus.Rejected);

        // Logged at the gate: one step, with a count and arrival time.
        var gateDetail = await service.Get(gate.Id);
        gateDetail.History.Single().Note.ShouldBe("Recorded at arrival");
        gateDetail.PlReceived.ShouldNotBeNull();
        gateDetail.ReceivedAtUtc.ShouldNotBeNull();

        // Orders and endings have no count, and only a received, unstocked delivery is offered for stocking.
        new[] { order, transit, cancelled, rejected }.ShouldAllBe(d => d.PlReceived == null && d.PlOrdered > 0);
        (await service.Get(cancelled.Id)).History.First().Note.ShouldNotBeNullOrWhiteSpace();
        (await service.Get(rejected.Id)).History.First().Note.ShouldNotBeNullOrWhiteSpace();
        var options = await Resolve<CycleAppService>().GetStockingOptions(new GetStockingOptionsInput());
        options.Deliveries.Select(d => d.Id).ShouldBe(new[] { gate.Id });

        // Each takes only its next steps.
        await Should.ThrowAsync<Abp.UI.UserFriendlyException>(() => service.UpdateStatus(new Capstone.Resources.UpdateFryDeliveryStatusInput { DeliveryId = gate.Id, Status = Capstone.Resources.FryDeliveryStatus.Cancelled, Note = "too late" }));
        await Should.ThrowAsync<Abp.UI.UserFriendlyException>(() => service.UpdateStatus(new Capstone.Resources.UpdateFryDeliveryStatusInput { DeliveryId = cancelled.Id, Status = Capstone.Resources.FryDeliveryStatus.Rejected, Note = "weak fry" }));
        await Should.ThrowAsync<Abp.UI.UserFriendlyException>(() => service.Receive(new Capstone.Resources.ReceiveFryInput { DeliveryId = cancelled.Id, PlReceived = 1000 }));
        await Should.ThrowAsync<Abp.UI.UserFriendlyException>(() => service.Receive(new Capstone.Resources.ReceiveFryInput { DeliveryId = rejected.Id, PlReceived = 1000 }));

        // The order due today arrives: counted, and now offered for stocking.
        LoginAsTenant(SimpleSampleDataBuilder.FarmCode, "konacsus");
        await Resolve<Capstone.Resources.FryDeliveryAppService>().Receive(new Capstone.Resources.ReceiveFryInput { DeliveryId = transit.Id, FryReceiptNo = "RDX-TEST-01", PlReceived = 182500, SfscNo = "SFSC-TEST" });
        LoginAsTenant(SimpleSampleDataBuilder.FarmCode, "arkabubba");
        var received = await service.Get(transit.Id);
        received.Status.ShouldBe(Capstone.Resources.FryDeliveryStatus.Received);
        received.History.Select(h => h.Status).ShouldBe(new[] { Capstone.Resources.FryDeliveryStatus.Received, Capstone.Resources.FryDeliveryStatus.Ordered });
        (await Resolve<CycleAppService>().GetStockingOptions(new GetStockingOptionsInput())).Deliveries.Select(d => d.Id).ShouldContain(transit.Id);

        // The order is cancelled with a reason, and the Owner takes the cancel back.
        await service.UpdateStatus(new Capstone.Resources.UpdateFryDeliveryStatusInput { DeliveryId = order.Id, Status = Capstone.Resources.FryDeliveryStatus.Cancelled, Note = "Changed hatchery" });
        await service.UndoLastStep(new Capstone.Resources.UndoDeliveryStepInput { DeliveryId = order.Id, Reason = "Hatchery found stock after all" });
        (await service.Get(order.Id)).Status.ShouldBe(Capstone.Resources.FryDeliveryStatus.Ordered);
    }

    // ---------------------------------------------------------------- DEC-127: one, two and covering technicians
    [Fact]
    public async Task Each_technician_sees_the_ponds_they_look_after_including_a_shared_pond_and_a_cover()
    {
        async Task<System.Collections.Generic.Dictionary<string, BatchListDto>> OpenAs(string user)
        {
            LoginAsTenant(SimpleSampleDataBuilder.FarmCode, user);
            return (await Resolve<BatchAppService>().GetAll(new GetBatchesInput { OpenOnly = true })).ToDictionary(b => b.PondCode);
        }

        var asOwner = await OpenAs("arkabubba");
        asOwner.Values.ShouldAllBe(b => !b.IsMine);
        asOwner["EP-01"].TechnicianNames.ShouldBe(new[] { "Kim Onacsus" });
        asOwner["HP-01"].TechnicianNames.Count.ShouldBe(2); // shared, as equals
        asOwner["HP-01"].TechnicianName.ShouldContain(" and ");
        asOwner["CP-01"].CoverActive.ShouldBeTrue(); // Kim covers Far's days off
        asOwner["CP-01"].LookingAfterName.ShouldBe("Kim Onacsus");

        var kim = await OpenAs("konacsus");
        kim.Values.ShouldAllBe(b => b.IsMine); // own, shared and covering
        var far = await OpenAs("filusyam");
        far["CP-01"].IsMine.ShouldBeTrue();
        far["HP-01"].IsMine.ShouldBeTrue();
        far["EP-01"].IsMine.ShouldBeFalse();

        // Daily log status puts the person's own ponds first.
        var rows = (await Resolve<Capstone.Logbooks.FeedingAppService>().GetDailyStatus(new Capstone.Logbooks.Dto.GetDailyLogStatusInput())).Rows;
        rows.TakeWhile(r => r.IsMine).Select(r => r.PondCode).OrderBy(c => c).ShouldBe(new[] { "CP-01", "HP-01" });
    }

    [Fact]
    public async Task A_missing_SFSC_is_listed_at_close_and_on_the_trace_report()
    {
        var running = Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.TenantId == _farm && b.Status == BatchStatus.Stocked).Select(b => b.Id).First());
        var closed = Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.TenantId == _farm && b.Status == BatchStatus.Closed).Select(b => b.Id).First());

        (await Resolve<BatchAppService>().GetCloseCheck(running)).SfscMissing.ShouldBeTrue();
        (await Resolve<BatchAppService>().GetCloseCheck(closed)).SfscMissing.ShouldBeFalse();
        (await Resolve<Capstone.Reports.TraceAppService>().GetBatchTrace(running)).FrySource.SfscMissing.ShouldBeTrue();
        (await Resolve<Capstone.Reports.TraceAppService>().GetBatchTrace(closed)).FrySource.SfscMissing.ShouldBeFalse();
    }

    /// <summary>The running cycle's first three partial harvests cover the harvest and sales scenarios (DEC-80 to DEC-86).</summary>
    [Fact]
    public async Task The_partial_harvests_cover_the_harvest_and_sales_scenarios()
    {
        var harvests = (await Resolve<HarvestAppService>().GetList(new GetHarvestsInput { MaxResultCount = 100 })).Items;
        harvests.Count.ShouldBe(29); // 20 from the earlier cycles (DEC-200)
        var running = harvests.Where(h => h.BatchCode.StartsWith("2026-09")).ToList();
        var ep = running.Single(h => h.PondCode == "EP-01" && h.HarvestType == HarvestType.Partial);
        var cp = running.Single(h => h.PondCode == "CP-01" && h.HarvestType == HarvestType.Partial && h.TotalKg == 125m);
        var hp = running.Single(h => h.PondCode == "HP-01" && h.HarvestType == HarvestType.Partial);

        ep.SaleStatus.ShouldBe(HarvestSaleStatus.Sold);
        ep.NotSoldKg.ShouldBe(6m);
        ep.LotCode.ShouldEndWith("-02");
        cp.SaleStatus.ShouldBe(HarvestSaleStatus.PartlySold);
        cp.UnaccountedKg.ShouldBe(25m); // the voided duplicate does not count
        hp.SaleStatus.ShouldBe(HarvestSaleStatus.Unsold);

        // Each customer's receipt lists its own crates; the staff crate is on none.
        var epCrates = (await Resolve<HarvestAppService>().Get(ep.Id)).Crates;
        epCrates.Count(c => c.SaleId == null).ShouldBe(1);
        var sales = Resolve<SaleAppService>();
        foreach (var saleId in epCrates.Where(c => c.SaleId != null).Select(c => c.SaleId.Value).Distinct())
        {
            var sale = await sales.Get(saleId);
            sale.Crates.Sum(c => c.Kg).ShouldBe(sale.TotalKg);
        }

        (await sales.GetAll(new GetSalesInput { OverdueOnly = true, MaxResultCount = 100 })).Items.ShouldNotBeEmpty();
        (await Resolve<Capstone.Reports.TraceAppService>().GetLotTrace(hp.LotCode)).WithdrawalNotMetCount.ShouldBe(1);
    }

    /// <summary>
    /// The later running-cycle scenarios: Emergency harvests with and without shrimp left and unsold follow-ups (DEC-140),
    /// Base-[grams] pricing (DEC-141, DEC-210), upcoming harvests (DEC-147) and water-quality alert states (DEC-150).
    /// </summary>
    [Fact]
    public async Task The_running_cycle_covers_emergency_follow_up_pricing_and_alert_scenarios()
    {
        var harvests = (await Resolve<HarvestAppService>().GetList(new GetHarvestsInput { MaxResultCount = 100 })).Items;

        // CP-02 was emptied and waits for Close Batch; HP-01 still has shrimp.
        var emptied = harvests.Single(h => h.PondCode == "CP-02");
        emptied.HarvestType.ShouldBe(HarvestType.Emergency);
        emptied.ShrimpLeft.ShouldBe(false);
        emptied.EmergencyReason.ShouldBe(EmergencyReason.PoorWaterConditions);
        emptied.BatchStatus.ShouldBe(BatchStatus.Harvested);
        emptied.UnaccountedKg.ShouldBe(50m);
        var partOfPond = harvests.Single(h => h.PondCode == "HP-01" && h.HarvestType == HarvestType.Emergency);
        partOfPond.ShrimpLeft.ShouldBe(true);
        partOfPond.EmergencyReason.ShouldBe(EmergencyReason.DiseaseConcern);
        partOfPond.BatchStatus.ShouldBe(BatchStatus.Stocked);
        partOfPond.UnaccountedKg.ShouldBe(50m);

        var chosenDay = harvests.Single(h => h.PondCode == "CP-01" && h.TotalKg == 120m);
        chosenDay.UnaccountedKg.ShouldBe(22m);
        chosenDay.FollowUpChosenOn.ShouldNotBeNull();
        chosenDay.FollowUpDue.ShouldBeFalse();

        var dashboard = await Resolve<Capstone.Dashboard.DashboardAppService>().Get();
        dashboard.UnsoldFollowUps.ShouldContain(f => f.HarvestId == emptied.Id);
        dashboard.UnsoldFollowUps.ShouldNotContain(f => f.HarvestId == chosenDay.Id);
        dashboard.UpcomingHarvests.Select(u => u.PondCode).OrderBy(c => c).ShouldBe(new[] { "CP-01", "EP-01", "HP-01" });
        // HP-01's low DO is open, CP-01's high pH has an action, and every older alert has a later in-range reading.
        dashboard.WaterQualityAlerts.Select(a => $"{a.PondCode} {a.AlertStatus}").OrderBy(a => a).ShouldBe(new[] { "CP-01 Action taken", "HP-01 Open" });

        // The farm's Base-10 and Base-12 prices are offered; the Base-10 lines are priced at and above the 10 g base (DEC-210).
        (await Resolve<SaleAppService>().GetBaseGramsPrices()).Select(s => s.BaseGrams).ShouldBe(new[] { 10m, 12m });
        // Every sample harvest is sellable (18 g or more), so each Base-10 line is priced by the formula above the base.
        var base10 = Q(c => c.SaleLines.IgnoreQueryFilters().Where(l => l.TenantId == _farm && l.BasePricePerKg == 210m)
            .Select(l => new { l.PricePerKg, l.PriceAbwG, l.BaseGrams, l.StepPerG }).ToList());
        base10.ShouldNotBeEmpty();
        base10.ShouldAllBe(l => l.BaseGrams == 10m && l.StepPerG == 5m && l.PriceAbwG >= 18m && l.PricePerKg == SaleLine.BaseGramsPrice(210m, 10m, 5m, l.PriceAbwG.Value));
        Q(c => c.Harvests.IgnoreQueryFilters().Where(h => h.TenantId == _farm && h.AbwG != null).Min(h => h.AbwG)).ShouldNotBeNull().ShouldBeGreaterThanOrEqualTo(18m);

        // The first treatment's withdrawal had ended by the later harvest; the second one was applied after it.
        (await Resolve<Capstone.Reports.TraceAppService>().GetLotTrace(partOfPond.LotCode)).WithdrawalNotMetCount.ShouldBe(0);
    }

    // ---------------------------------------------------------------- DEC-200: the cycle report and the cycles comparison
    [Fact]
    public async Task The_history_gives_the_cycle_report_and_the_comparison_real_figures()
    {
        var analytics = Resolve<Capstone.Reports.CycleAnalyticsAppService>();
        var comparison = await analytics.GetCycleComparison();
        comparison.Cycles.Count.ShouldBe(6);
        comparison.Cycles.Count(c => !c.IsProvisional).ShouldBe(5);
        comparison.Median.ShouldNotBeNull();
        comparison.Cycles.Where(c => !c.IsProvisional).ShouldAllBe(c => c.Fcr > 1m && c.Fcr < 2m && c.SurvivalPct > 60m && c.SurvivalPct < 90m && c.Revenue > c.InputCost && c.AbwCurve.Count >= 6);
        // The wet-season cycles did worse than the dry ones.
        comparison.Cycles.Single(c => c.CycleCode == "2024-09-SNA-01").Fcr.Value.ShouldBeGreaterThan(comparison.Cycles.Single(c => c.CycleCode == "2024-02-GSH-01").Fcr.Value);

        var wet = comparison.Cycles.Single(c => c.CycleCode == "2025-09-RDX-01");
        var report = await analytics.GetCycleAnalytics(wet.CycleId);
        report.Batches.Count.ShouldBe(3);
        report.FarmUsual.BatchCount.ShouldBe(12);
        report.FarmUsual.AbwCurve.Count.ShouldBeGreaterThan(5);
        report.Weeks.Count.ShouldBeGreaterThanOrEqualTo(12);
        report.Weeks.ShouldContain(w => w.TrayLeftoverPct > 0);
        report.Water.ShouldContain(w => w.Code == ReferenceData.ParameterCodes.DO && w.Low > 0 && w.InRangePct < 100m);
        report.Swings.Single(x => x.Code == ReferenceData.ParameterCodes.PH).Swing.ShouldNotBeNull();
        report.MortalityByCause.ShouldContain(c => c.Cause == (int)MortalityCause.Disease);
        report.Batches.ShouldAllBe(b => b.Records.FeedingsLogged < b.Records.FeedingsExpected && b.Records.FeedingsLogged > b.Records.FeedingsExpected * 0.9);
        report.Batches.ShouldAllBe(b => b.Records.TrayChecksExpected > 0 && b.Sales.Customers.Count > 0 && b.Sales.AvgPricePerKg > 0);
        report.Finance.Revenue.ShouldBe(wet.Revenue);
    }
}
