using Abp.UI;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Production;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>Inventory ledger, cycle report finance and harvest summary (AC-05, AC-12, AC-14; D-19; DEC-15, DEC-68).</summary>
public class InventorySales_Tests : FpmsTestBase
{
    [Fact]
    public async Task Costed_receipt_creates_a_lot_with_its_own_cost()
    {
        var feedItem = Q(c => c.InventoryItems.IgnoreQueryFilters().Single(i => i.ProductName == "Shrimp Grower #3").Id);
        var inventory = Resolve<InventoryAppService>();
        var result = await inventory.RecordReceipt(new RecordReceiptInput
        {
            ItemId = feedItem, LotNumber = "FG-1020", ReceivedDate = new DateOnly(2026, 10, 20), Quantity = 1700, UnitCost = 85, Supplier = "Feed Dealer",
        });

        result.QuantityOnHand.ShouldBe(1700m);
        result.UnitCost.ShouldBe(85m); // lot-based cost: the older lot keeps its 75
        Q(c => c.InventoryLots.IgnoreQueryFilters().Single(l => l.LotNumber == "FG-0601").UnitCost).ShouldBe(75m);
        await Should.ThrowAsync<UserFriendlyException>(() => inventory.RecordReceipt(new RecordReceiptInput
        {
            ItemId = feedItem, LotNumber = "FG-1020", ReceivedDate = new DateOnly(2026, 10, 21), Quantity = 10, UnitCost = 85,
        }));
    }

    [Fact]
    public async Task Feed_and_pond_stock_receipts_are_recorded_apart_with_cost_from_each_line_amount()
    {
        // DEC-163: the amount on the receipt for each line sets that item's cost per unit.
        var feed = Q(c => c.InventoryItems.IgnoreQueryFilters().Single(i => i.ProductName == "Shrimp Grower #3").Id);
        var lime = Q(c => c.InventoryItems.IgnoreQueryFilters().Single(i => i.ProductName == "Agricultural lime").Id);
        var inventory = Resolve<InventoryAppService>();
        // DEC-245: feeds and pond stocks are separate receipts, which may share the supplier's receipt number.
        await Should.ThrowAsync<UserFriendlyException>(() => inventory.RecordReceiptLines(new RecordReceiptLinesInput
        {
            LotNumber = "SI-4471", ReceivedDate = new DateOnly(2026, 10, 22),
            Lines = new() { new() { ItemId = feed, Quantity = 500 }, new() { ItemId = lime, Quantity = 300 } },
        }));
        await Should.ThrowAsync<UserFriendlyException>(() => inventory.RecordReceiptLines(new RecordReceiptLinesInput
        {
            LotNumber = "SI-4471", ReceivedDate = new DateOnly(2026, 10, 22), Category = InventoryCategory.Feed,
            Lines = new() { new() { ItemId = lime, Quantity = 300 } },
        }));

        var feeds = await inventory.RecordReceiptLines(new RecordReceiptLinesInput
        {
            LotNumber = "SI-4471", ReceivedDate = new DateOnly(2026, 10, 22), Supplier = "Agri Supply", Category = InventoryCategory.Feed,
            Lines = new() { new() { ItemId = feed, Quantity = 500, LineTotal = 42500 } },
        });
        var pondStocks = await inventory.RecordReceiptLines(new RecordReceiptLinesInput
        {
            LotNumber = "SI-4471", ReceivedDate = new DateOnly(2026, 10, 22), Supplier = "Agri Supply", Category = InventoryCategory.PondStock,
            Lines = new() { new() { ItemId = lime, Quantity = 300, LineTotal = 2550 } },
        });
        feeds.Single().UnitCost.ShouldBe(85m);
        pondStocks.Single().UnitCost.ShouldBe(8.5m);

        // The same item twice on one receipt is refused.
        await Should.ThrowAsync<UserFriendlyException>(() => inventory.RecordReceiptLines(new RecordReceiptLinesInput
        {
            LotNumber = "SI-4472", ReceivedDate = new DateOnly(2026, 10, 22),
            Lines = new() { new() { ItemId = feed, Quantity = 1 }, new() { ItemId = feed, Quantity = 2 } },
        }));
    }

    [Fact]
    public async Task Finance_report_lists_every_cycle_with_its_margin_and_unpaid_balance()
    {
        // DEC-167: the cycle's figures are the sum of its batches', and the margin is revenue less direct costs.
        var report = await Resolve<Capstone.Reports.ReportAppService>().GetCycleFinance();
        report.Cycles.ShouldNotBeEmpty();
        foreach (var c in report.Cycles)
        {
            c.Revenue.ShouldBe(c.Batches.Sum(b => b.Revenue));
            c.GrossMargin.ShouldBe(c.Revenue - (c.FryCost + c.FeedCost + c.OtherStockCost));
            c.Collected.ShouldBeLessThanOrEqualTo(c.Revenue);
            c.IsProvisional.ShouldBe(c.Status != CycleStatus.Closed);
        }

        report.TotalRevenue.ShouldBe(report.Cycles.Sum(c => c.Revenue));
        report.UnpaidByCustomer.ShouldAllBe(u => u.Unpaid > 0);
    }

    [Fact]
    public async Task Cycle_compliance_record_lists_mortality_and_treatments_with_safe_harvest_dates()
    {
        // DEC-168: the record covers every batch of the cycle; a treatment with a withdrawal period has a safe harvest date.
        var record = await Resolve<Capstone.Reports.ReportAppService>().GetCycleCompliance(CycleId("C-2026-01"));
        record.CycleCode.ShouldBe("C-2026-01");
        record.ChemicalApplications.Where(c => c.WithdrawalDays > 0).ShouldAllBe(c => c.SafeHarvestDate != null);
        record.MortalityEvents.ShouldAllBe(m => m.Count >= 0);
        record.WaterQualityExceptions.Select(w => w.ObservedAtUtc).ShouldBeInOrder(SortDirection.Descending);
    }

    [Fact]
    public async Task Stock_on_hand_equals_the_movement_ledger()
    {
        var lots = await Resolve<InventoryAppService>().GetLots(null);
        foreach (var lot in lots)
        {
            var ledger = Q(c => c.StockMovements.IgnoreQueryFilters().Where(m => m.LotId == lot.Id).Sum(m => m.Quantity));
            lot.QuantityOnHand.ShouldBe(ledger);
        }

        lots.Single(l => l.LotNumber == "FG-0601").QuantityOnHand.ShouldBe(1700m);
        lots.Single(l => l.LotNumber == "LM-0515").QuantityOnHand.ShouldBe(500m);
    }

    [Fact]
    public async Task Adjustment_requires_a_reason()
    {
        await ThrowsAny(() => Resolve<InventoryAppService>().RecordAdjustment(new RecordAdjustmentInput { LotId = LotId(FeedLot), Quantity = -5, Reason = "" }));
        var qty = await Resolve<InventoryAppService>().RecordAdjustment(new RecordAdjustmentInput { LotId = LotId(FeedLot), Quantity = -5, Reason = "Wet bags discarded" });
        qty.ShouldBe(1695m);
    }

    [Fact]
    public async Task Cycle_report_shows_margin_over_feed_chemicals_and_pl()
    {
        var report = await Resolve<Reports.ReportAppService>().GetCyclePerformance(CycleId("C-2026-01"));
        var reference = report.Batches.Single(b => b.BatchCode == ReferenceBatch);
        reference.Finance.Revenue.ShouldBe(930000m);
        reference.Finance.InventoryUsageCost.ShouldBe(225000m); // 3,000 kg × 75
        // DEC-68: the whole ₱135,000 delivery cost shared by stocking count: 200k of 450k stocked → 60,000.
        reference.Finance.PlCost.ShouldBe(60000m);
        reference.Finance.Margin.ShouldBe(930000m - 225000m - 60000m);
        reference.Finance.MarginLabel.ShouldContain("feed, chemicals and PL");
        report.TotalFeedKg.ShouldBe(3300m);
        report.TotalHarvestKg.ShouldBe(2500m);
        reference.Feed.Single().QuantityKg.ShouldBe(3000m);
        reference.Growth.Count.ShouldBe(2);
    }

    [Fact]
    public async Task Harvest_summary_uses_farm_day_boundaries()
    {
        // The seeded Total harvest is at 06:00 on 8 Sep (Asia/Manila) = 22:00 UTC on 7 Sep.
        var reports = Resolve<Reports.ReportAppService>();
        (await reports.GetHarvestSummary(new Reports.Dto.HarvestSummaryInput { From = new DateOnly(2026, 9, 8), To = new DateOnly(2026, 9, 8) })).TotalKg.ShouldBe(2500m);
        (await reports.GetHarvestSummary(new Reports.Dto.HarvestSummaryInput { From = new DateOnly(2026, 9, 7), To = new DateOnly(2026, 9, 7) })).Harvests.ShouldBeEmpty();
        var summary = await reports.GetHarvestSummary(new Reports.Dto.HarvestSummaryInput { CycleId = CycleId("C-2026-01") });
        summary.CustomerAllocation.Single().Kg.ShouldBe(2500m);
        summary.SalesAmount.ShouldBe(930000m);
        summary.Batches.Single().SurvivalRatePct.ShouldBe(71.43m); // 2,500 kg ÷ 17.5 g = 142,857 pieces of 200,000 (DEC-191)
    }
}
