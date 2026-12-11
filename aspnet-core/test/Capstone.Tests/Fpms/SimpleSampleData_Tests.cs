using Abp.Events.Bus;
using Abp.Events.Bus.Entities;
using Capstone.Compliance;
using Capstone.EntityFrameworkCore.Seed.Development;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.Production.Dto;
using Capstone.Resources;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;
using Xunit.Abstractions;

namespace Capstone.Tests.Fpms;

/// <summary>
/// The defense sample (DEC-218): USM Aqua GenSan (six earthen ponds, closed 2025–2026 cycles, running Sep and Nov 2026
/// cycles, live preparation and fry delivery pipeline) and Sarangani Aqualand (three concrete tanks, super-intensive).
/// Verifies every mathematical, biological, inventory and workflow invariant.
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
    public async Task Six_earthen_ponds_in_the_intensive_band_with_every_status_and_accreditation_history()
    {
        var ponds = await Resolve<PondAppService>().GetAll(includeArchived: true);
        ponds.Select(p => p.PondCode).OrderBy(c => c).ShouldBe(new[] { "EP-01", "EP-02", "EP-03", "EP-04", "EP-05", "EP-06" });
        ponds.Single(p => p.PondCode == "EP-01").Status.ShouldBe(PondDisplayStatus.InProduction);
        ponds.Single(p => p.PondCode == "EP-02").Status.ShouldBe(PondDisplayStatus.PostHarvest);
        ponds.Single(p => p.PondCode == "EP-03").Status.ShouldBe(PondDisplayStatus.InProduction);
        ponds.Single(p => p.PondCode == "EP-04").Status.ShouldBe(PondDisplayStatus.UnderMaintenance);
        ponds.Single(p => p.PondCode == "EP-05").Status.ShouldBe(PondDisplayStatus.Prepared);
        ponds.Single(p => p.PondCode == "EP-06").Status.ShouldBe(PondDisplayStatus.UnderPreparation);

        var all = Q(c => c.Ponds.IgnoreQueryFilters().Where(p => p.TenantId == _farm).ToList());
        all.ShouldAllBe(p => p.ConstructionType == PondConstructionType.Earthen);
        var batches = Batches();
        batches.ShouldAllBe(b => b.PlCountStocked / b.PondAreaM2AtStocking >= 70m && b.PlCountStocked / b.PondAreaM2AtStocking <= 90m);
        batches.ShouldAllBe(b => b.DensityFlag == DensityFlag.Within && b.HatcheryAccreditationId != null);

        // DEC-209: 2025 batches link to the 2022–2025 BFAR accreditations, 2026 GSH/SNA batches to the Oct 2025 renewals.
        var certs = Q(c => c.HatcheryCertificates.IgnoreQueryFilters().Where(x => x.TenantId == _farm).ToDictionary(x => x.Id));
        batches.Where(b => b.BatchCode.StartsWith("2025-")).ShouldAllBe(b => certs[b.HatcheryAccreditationId.Value].CertificateNo.EndsWith("RNW101722"));
        batches.Where(b => b.BatchCode.StartsWith("2026-02-") || b.BatchCode.StartsWith("2026-09-"))
            .ShouldAllBe(b => certs[b.HatcheryAccreditationId.Value].CertificateNo.EndsWith("RNW101725"));

        Q(c => c.Users.IgnoreQueryFilters().Count(u => u.TenantId == _farm)).ShouldBe(3); // Emes, Reteid, Jun
        var cycles = Q(c => c.ProductionCycles.IgnoreQueryFilters().Where(x => x.TenantId == _farm).ToList());
        cycles.Count(x => x.Status == CycleStatus.Closed).ShouldBe(3);
        cycles.Count(x => x.Status == CycleStatus.Active).ShouldBe(2);
        batches.Count(b => b.Status == BatchStatus.Closed).ShouldBe(12);

        var settings = Q(c => c.FarmSettings.IgnoreQueryFilters().Single(s => s.Id == _farm));
        settings.DefaultHarvestTargetAbwG.ShouldBe(18m);
        settings.DefaultMaxCultureDays.ShouldBe(90);
        settings.UnsoldFollowUpDays.ShouldBe(7);
        (await Resolve<SaleAppService>().GetBaseGramsPrices()).Select(p => p.BaseGrams).ShouldBe(new[] { 10m, 12m });
    }

    [Fact]
    public void Harvests_survival_dates_crates_abw_and_pricing_reconcile()
    {
        var batches = Batches();
        var cycles = Q(c => c.ProductionCycles.IgnoreQueryFilters().Where(x => x.TenantId == _farm).ToDictionary(x => x.Id));
        var harvests = Q(c => c.Harvests.IgnoreQueryFilters().Include(h => h.Crates).Include(h => h.Disposals).Where(h => h.TenantId == _farm).ToList());
        var logs = Q(c => c.ProductionLogs.IgnoreQueryFilters().Where(l => l.TenantId == _farm && !l.IsDeleted).ToList());
        var feedings = Q(c => c.FeedingSessions.IgnoreQueryFilters().Where(f => f.TenantId == _farm && !f.IsDeleted).ToList());
        var activeSaleIds = Q(c => c.Sales.IgnoreQueryFilters().Where(s => s.TenantId == _farm && !s.IsDeleted).Select(s => s.Id).ToHashSet());
        var lines = Q(c => c.SaleLines.IgnoreQueryFilters().Where(l => l.TenantId == _farm && activeSaleIds.Contains(l.SaleId)).ToList());
        var containers = Q(c => c.ContainerTypes.IgnoreQueryFilters().Where(x => x.TenantId == _farm).ToDictionary(x => x.Id));

        foreach (var b in batches)
        {
            var mine = harvests.Where(h => h.BatchId == b.Id).ToList();
            var pieces = mine.Sum(h => h.TotalKg * 1000m / h.AbwG.Value);
            pieces.ShouldBeLessThanOrEqualTo(b.PlCountStocked.Value, b.BatchCode);
            (pieces / b.PlCountStocked.Value * 100m).ShouldBeInRange(0m, 100m);

            var start = Local(b.StockingDate.Value.AddDays(-1));
            var end = b.ClosedAtUtc ?? cycles[b.CycleId].ClosedAtUtc ?? DateTime.UtcNow.AddHours(1);
            logs.Where(l => l.BatchId == b.Id).ShouldAllBe(l => l.ObservedAtUtc >= start && l.ObservedAtUtc <= end, b.BatchCode);
            feedings.Where(f => f.BatchId == b.Id).ShouldAllBe(f => f.FeedDate > b.StockingDate.Value && f.FeedDate.ToDateTime(TimeOnly.MinValue) <= end, b.BatchCode);
            mine.ShouldAllBe(h => h.HarvestedAtUtc > start && h.HarvestedAtUtc <= end, b.BatchCode);
        }

        foreach (var h in harvests)
        {
            if (h.Crates.Count > 0)
            {
                h.Crates.Sum(c => c.Kg).ShouldBe(h.TotalKg, h.LotCode);
                h.Crates.Where(c => c.GrossKg.HasValue).ShouldAllBe(c => c.GrossKg - c.TareKg == c.Kg);
            }

            // DEC-210: every planned harvest is 18 g+; only EP-02's disease salvage Emergency harvest is ~14.8 g.
            if (h.HarvestType == HarvestType.Emergency && h.ShrimpLeft == false)
            {
                h.AbwG.Value.ShouldBeInRange(14m, 16m);
            }
            else
            {
                h.AbwG.Value.ShouldBeGreaterThanOrEqualTo(18m, h.LotCode);
            }

            (lines.Where(l => l.HarvestId == h.Id).Sum(l => l.Kg) + h.Disposals.Sum(d => d.Kg)).ShouldBeLessThanOrEqualTo(h.TotalKg, h.LotCode);

            // No crate holds more than its usual kg and the tally's small over-reading.
            h.Crates.Where(c => c.ContainerTypeId.HasValue && containers[c.ContainerTypeId.Value].NominalKg.HasValue)
                .ShouldAllBe(c => c.Kg <= containers[c.ContainerTypeId.Value].NominalKg.Value + 2m, h.LotCode);
        }

        // DEC-228: every sale's boxes hold exactly its kg sold, in full boxes and at most one part-full box.
        var boxes = Q(c => c.SaleBoxes.IgnoreQueryFilters().Where(b => b.TenantId == _farm && activeSaleIds.Contains(b.SaleId)).ToList());
        boxes.ShouldNotBeEmpty();
        foreach (var sale in boxes.GroupBy(b => b.SaleId))
        {
            sale.Sum(b => b.Kg).ShouldBe(lines.Where(l => l.SaleId == sale.Key).Sum(l => l.Kg));
            sale.ShouldAllBe(b => b.Count > 0 && b.Kg > 0);
            sale.Count(b => b.ContainerTypeId.HasValue && b.Kg < b.Count * containers[b.ContainerTypeId.Value].NominalKg.GetValueOrDefault()).ShouldBeLessThanOrEqualTo(1);
        }

        // Base-[grams] lines always sit at or above their base grams and compute exact prices; the farm's customers do not re-weigh, so no line has a customer-accepted kg.
        var baseLines = lines.Where(l => l.PriceMethod == PriceMethod.BaseGrams).ToList();
        baseLines.ShouldNotBeEmpty();
        baseLines.ShouldAllBe(l => l.PriceAbwG >= l.BaseGrams && l.PricePerKg == SaleLine.BaseGramsPrice(l.BasePricePerKg.Value, l.BaseGrams.Value, l.StepPerG.Value, l.PriceAbwG.Value));
        lines.ShouldAllBe(l => l.CustomerAcceptedKg == null);
        lines.ShouldContain(l => l.PriceMethod == PriceMethod.Fixed);
    }

    [Fact]
    public async Task Inventory_ledger_and_pond_preparation_stock_reconcile()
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
            if (balance < 0)
            {
                lot.LotNumber.ShouldBe("DL-261001");
                lot.NeedsReconciliation.ShouldBeTrue();
            }
        }

        // Expired fry mash lot with stock left, and preparation stock on stocked, waiting and abandoned rounds (DEC-201).
        var expired = lots.Single(l => l.LotNumber == "FM-260504");
        moves.Where(m => m.LotId == expired.Id).Sum(m => m.Quantity).ShouldBeGreaterThan(0m);
        moves.Where(x => x.FeedingSessionId != null).ShouldAllBe(x => x.Type == StockMovementType.Usage && x.BatchId != null);
        moves.Where(x => x.PreparationEntryId != null && x.BatchId != null).ShouldNotBeEmpty();
        moves.Where(x => x.PreparationEntryId != null && x.BatchId == null).ShouldNotBeEmpty(); // EP-04 abandoned + EP-05/EP-06 waiting
        moves.Where(x => x.PreparationEntryId != null && x.ReversesMovementId != null).Count().ShouldBe(1); // EP-01 post-stocking correction

        var finance = await Resolve<Capstone.Reports.ReportAppService>().GetCycleFinance();
        finance.PreparationNotStockedCost.ShouldBeGreaterThan(0m);
        finance.PreparationAbandonedCost.ShouldBeGreaterThan(0m);
    }

    [Fact]
    public async Task Multi_cycle_comparison_fcr_survival_and_trays_are_believable()
    {
        var analytics = Resolve<Capstone.Reports.CycleAnalyticsAppService>();
        var comparison = await analytics.GetCycleComparison();
        comparison.Cycles.Count.ShouldBe(5);
        comparison.Cycles.Count(c => !c.IsProvisional).ShouldBe(3);
        comparison.Median.ShouldNotBeNull();

        foreach (var c in comparison.Cycles)
        {
            _output.WriteLine($"{c.CycleCode}: harvest {c.HarvestKg:0.0} kg, survival {c.SurvivalPct:0.0}%, FCR {c.Fcr:0.00}, ABW {c.FinalAbwG:0.0} g, revenue ₱{c.Revenue:N0}, input cost ₱{c.InputCost:N0}, margin ₱{c.Margin:N0}");
            if (c.SurvivalPct.HasValue)
            {
                c.SurvivalPct.Value.ShouldBeLessThanOrEqualTo(100m);
            }
        }

        // Wet-season 2025 cycle had higher FCR than the dry-season cycles; all finished cycles have believable FCR, survival and positive margins.
        var dry25 = comparison.Cycles.Single(c => c.CycleCode == "2025-02-GSH-01");
        var wet25 = comparison.Cycles.Single(c => c.CycleCode == "2025-08-SNA-01");
        var dry26 = comparison.Cycles.Single(c => c.CycleCode == "2026-02-GSH-01");
        wet25.Fcr.Value.ShouldBeGreaterThan(dry25.Fcr.Value);
        foreach (var c in new[] { dry25, wet25, dry26 })
        {
            c.Fcr.Value.ShouldBeInRange(1.2m, 1.7m);
            c.SurvivalPct.Value.ShouldBeInRange(70m, 86m);
            c.FinalAbwG.Value.ShouldBeInRange(19m, 23m);
            c.Margin.ShouldBeGreaterThan(0m);
        }

        var report = await analytics.GetCycleAnalytics(dry26.CycleId);
        report.Batches.Count.ShouldBe(4);
        report.Weeks.ShouldContain(w => w.TraysChecked > 0 && w.TrayLeftoverPct > 0);
        report.Swings.Single(x => x.Code == Capstone.ReferenceData.ParameterCodes.PH).Swing.ShouldNotBeNull();
        report.MortalityByCause.ShouldContain(c => c.Cause == (int)MortalityCause.Disease);

        // Extra 5th feedings (DEC-206) and dated culture-plan updates at DOC 15 (DEC-198).
        Q(c => c.FeedingSessions.IgnoreQueryFilters().Count(s => s.TenantId == _farm && s.Session == 5 && s.FedAtTime != null)).ShouldBeGreaterThan(0);
        Q(c => c.BatchCulturePlans.IgnoreQueryFilters().Count(p => p.TenantId == _farm && p.TrayCheckEveryFeeding && p.Reason != null)).ShouldBeGreaterThanOrEqualTo(14);
    }

    [Fact]
    public async Task Dashboard_alerts_trace_warnings_printout_documents_and_technicians_work()
    {
        var dashboard = await Resolve<Capstone.Dashboard.DashboardAppService>().Get();
        dashboard.HarvestReadinessAlerts.Select(a => a.PondCode).ShouldContain("EP-01");
        (await Resolve<HarvestAppService>().GetReadyToHarvest()).ShouldContain(r => r.PondCode == "EP-01" && r.Readiness != "Growing");
        dashboard.HighMortality.ShouldContain(h => h.PondCode == "EP-01" && h.Cause == MortalityCause.WaterQuality);
        dashboard.WaterQualityAlerts.ShouldContain(a => a.PondCode == "EP-03" && a.AlertStatus == "Open");
        dashboard.WaterQualityAlerts.ShouldContain(a => a.PondCode == "EP-01" && a.AlertStatus == "Action taken");
        dashboard.StockAlerts.ShouldContain(a => a.Kind == "Low" && a.ItemName.Contains("N315"));
        dashboard.StockAlerts.ShouldContain(a => a.Kind == "Negative");
        dashboard.UnsoldFollowUps.ShouldContain(f => f.PondCode == "EP-02");
        dashboard.UnsoldFollowUps.ShouldNotContain(f => f.PondCode == "EP-01"); // EP-01's unsold partial has a future FollowUpOn
        dashboard.DocumentAlerts.Count.ShouldBeGreaterThanOrEqualTo(2);

        // Entry flags (Open ABW drop + Confirmed feeding ration), notifications, and printout documents (DEC-215).
        Q(c => c.EntryFlags.IgnoreQueryFilters().Count(f => f.TenantId == _farm && f.Status == EntryFlagStatus.Open && f.Kind == "Growth")).ShouldBe(1);
        Q(c => c.EntryFlags.IgnoreQueryFilters().Count(f => f.TenantId == _farm && f.Status == EntryFlagStatus.Confirmed && f.Kind == "Feeding")).ShouldBe(1);
        var notifications = await Resolve<Capstone.Alerts.NotificationAppService>().GetMine(new Capstone.Alerts.GetNotificationsInput());
        notifications.ShouldContain(n => n.Type == Capstone.Alerts.FarmNotificationType.DocumentExpired);
        notifications.ShouldContain(n => n.Type == Capstone.Alerts.FarmNotificationType.DocumentExpiring);

        var printed = await Resolve<PrintedDocuments>().GetAsync(DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8)));
        printed.RegistrationNo.ShouldBe("BFAR-R12-FP-SAMPLE-0107");
        printed.Others.ShouldContain(d => d.Number == "BFAR-GAQP-SAMPLE-0031");

        // Lot trace withdrawal warning on EP-02's Emergency harvest, and missing SFSC on EP-03.
        var harvests = (await Resolve<HarvestAppService>().GetList(new GetHarvestsInput { MaxResultCount = 100 })).Items;
        var ep02Harvest = harvests.Single(h => h.PondCode == "EP-02" && h.HarvestType == HarvestType.Emergency);
        (await Resolve<Capstone.Reports.TraceAppService>().GetLotTrace(ep02Harvest.LotCode)).WithdrawalNotMetCount.ShouldBe(1);
        var ep03Batch = Batches().Single(b => b.BatchCode == "2026-11-RDX-01-A");
        (await Resolve<BatchAppService>().GetCloseCheck(ep03Batch.Id)).SfscMissing.ShouldBeTrue();

        // Technician cover and shared pond (DEC-127): Al covers EP-01 and shares EP-03, while EP-02 is Reteid's alone.
        LoginAsTenant(SimpleSampleDataBuilder.FarmCode, "alja");
        var asAl = (await Resolve<BatchAppService>().GetAll(new GetBatchesInput { OpenOnly = true })).ToDictionary(b => b.PondCode);
        asAl["EP-01"].IsMine.ShouldBeTrue();
        asAl["EP-01"].CoverActive.ShouldBeTrue();
        asAl["EP-03"].IsMine.ShouldBeTrue();
        asAl["EP-03"].TechnicianNames.Count.ShouldBe(2);
        asAl["EP-02"].IsMine.ShouldBeFalse();
        LoginAsTenant(SimpleSampleDataBuilder.FarmCode, "emesyu");
    }

    [Fact]
    public async Task Fry_deliveries_sales_and_ready_to_stock_workflow_cover_every_step()
    {
        var sales = (await Resolve<SaleAppService>().GetAll(new GetSalesInput { MaxResultCount = 100 })).Items;
        sales.Count(s => s.PaymentStatus == PaymentStatus.Partial).ShouldBe(1);
        sales.Count(s => s.PaymentStatus == PaymentStatus.Unpaid).ShouldBe(2); // one overdue, one net-45 credit not yet due
        sales.Count(s => s.PaymentStatus == PaymentStatus.Paid).ShouldBeGreaterThan(20);
        (await Resolve<SaleAppService>().GetAll(new GetSalesInput { OverdueOnly = true, MaxResultCount = 100 })).Items.Count.ShouldBe(2);
        Q(c => c.Sales.IgnoreQueryFilters().Count(s => s.TenantId == _farm && s.IsDeleted)).ShouldBe(1); // voided duplicate
        Q(c => c.Customers.IgnoreQueryFilters().Count(x => x.TenantId == _farm)).ShouldBe(4);
        Q(c => c.HarvestDisposals.IgnoreQueryFilters().Select(d => d.Reason).Distinct().Count()).ShouldBe(3); // StaffOrHomeUse, GivenAway, SpoiledOrLost

        var deliveries = (await Resolve<FryDeliveryAppService>().GetAll(new GetFryDeliveriesInput { MaxResultCount = 100 })).Items;
        deliveries.Count(d => d.IsStocked).ShouldBe(5);
        var ready = deliveries.Single(d => d.Status == FryDeliveryStatus.Received && !d.IsStocked);
        deliveries.Count(d => d.Status == FryDeliveryStatus.Ordered).ShouldBe(2);
        deliveries.Count(d => d.Status == FryDeliveryStatus.Cancelled).ShouldBe(1);
        deliveries.Count(d => d.Status == FryDeliveryStatus.Rejected).ShouldBe(1);

        // DEC-202: unreceived orders/cancelled/rejected have no CostPhp or FryReceiptNo.
        Q(c => c.FryDeliveries.IgnoreQueryFilters().Where(d => d.TenantId == _farm && d.PlReceived == null).ToList())
            .ShouldAllBe(d => d.CostPhp == null && d.FryReceiptNo == null);

        // Ready for "Stock a batch": EP-05 Prepared and today's RDEX delivery offered in stocking options.
        var options = await Resolve<CycleAppService>().GetStockingOptions(new GetStockingOptionsInput());
        options.Deliveries.Select(d => d.Id).ShouldContain(ready.Id);
        options.Ponds.Select(p => p.PondCode).ShouldContain("EP-05");
    }

    [Fact]
    public async Task The_second_farm_is_semi_intensive_with_a_finished_crop_and_EP_01_ready_to_harvest()
    {
        var farm2 = GetTenantId(SimpleSampleDataBuilder.Farm2Code);
        Q(c => c.Users.IgnoreQueryFilters().Count(u => u.TenantId == farm2)).ShouldBe(2);
        Q(c => c.Customers.IgnoreQueryFilters().Count(x => x.TenantId == farm2)).ShouldBe(1);

        LoginAsTenant(SimpleSampleDataBuilder.Farm2Code, "hilusyam");
        var ponds = await Resolve<PondAppService>().GetAll(includeArchived: true);
        ponds.Select(p => p.PondCode).OrderBy(c => c).ShouldBe(new[] { "EP-01", "EP-02" });

        // Two crops of two batches: the finished crop closed, and EP-02 of the running crop harvested and closed.
        var batches = Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.TenantId == farm2).ToList());
        batches.Count.ShouldBe(4);
        batches.Count(b => b.Status == BatchStatus.Closed).ShouldBe(3);
        batches.ShouldAllBe(b => b.FarmingSystemAtStocking == FarmingSystem.SemiIntensive && b.PlCountStocked == 125_000);
        batches.ShouldAllBe(b => b.DensityFlag == DensityFlag.Within); // 50 PL/m², inside the semi-intensive band of 40 to 60
        Q(c => c.ProductionCycles.IgnoreQueryFilters().Count(x => x.TenantId == farm2 && x.Status == CycleStatus.Closed)).ShouldBe(1);

        // EP-01 is open, past the 18 g target, for the demo's Final harvest.
        var open = await Resolve<BatchAppService>().GetAll(new GetBatchesInput { OpenOnly = true });
        open.Count.ShouldBe(1);
        open[0].PondCode.ShouldBe("EP-01");
        open.ShouldAllBe(b => b.FcrToDate > 0.8m && b.FcrToDate < 1.8m);

        // Three harvests sold to the cold storage at Base-10, all paid.
        var sales = (await Resolve<SaleAppService>().GetAll(new GetSalesInput { MaxResultCount = 100 })).Items;
        sales.Count.ShouldBe(3);
        sales.ShouldAllBe(s => s.PaymentStatus == PaymentStatus.Paid);
        LoginAsTenant(SimpleSampleDataBuilder.FarmCode, "emesyu");
    }

    private List<PondBatch> Batches() =>
        Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.TenantId == _farm).ToList());

    private static DateTime Local(DateOnly d) => DateTime.SpecifyKind(d.ToDateTime(TimeOnly.MinValue).AddHours(-8), DateTimeKind.Utc);
}
