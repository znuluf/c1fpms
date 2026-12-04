using Abp.UI;
using Capstone.Domain;
using Capstone.Inventory;
using Capstone.Logbooks.Dto;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.Production.Dto;
using Capstone.ReferenceData;
using Capstone.Reports;
using Capstone.Reports.Dto;
using Capstone.Resources;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-201: pond stock applied in preparation is used from its lot, charged to the batch stocked from the round, and traced.</summary>
public class PreparationStock_Tests : FpmsTestBase
{
    private static DateOnly FarmToday() => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));

    private Guid LimeItemId => Q(c => c.InventoryItems.IgnoreQueryFilters().Single(i => i.ProductName == "Agricultural lime").Id);

    private async Task<Guid> LimeLotAsync(string lotNumber, decimal kg) =>
        (await Resolve<InventoryAppService>().RecordReceipt(new RecordReceiptInput
        {
            ItemId = LimeItemId, LotNumber = lotNumber, ReceivedDate = FarmToday().AddDays(-10), Quantity = kg, UnitCost = 12m, Supplier = "Agri supply",
        })).LotId;

    private static AddPreparationEntryInput Liming(Guid pondId, Guid lotId, decimal kg, DateTime at) => new()
    {
        PondId = pondId, ObservedAt = at, Kind = PreparationEntryKind.Application,
        Description = "Broadcast on the dry bottom", Usages = new() { new UsageLineInput { LotId = lotId, Quantity = kg } },
    };

    private async Task<Guid> StockAsync(Guid pondId, string receiptNo)
    {
        var deliveries = Resolve<FryDeliveryAppService>();
        var order = await deliveries.Create(new FryDeliveryEditDto
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = receiptNo, DeliveryDate = FarmToday(), PlOrdered = 100000,
        });
        await deliveries.Receive(new ReceiveFryInput { DeliveryId = order.Id, PlReceived = 100000 });
        var stocked = await Resolve<CycleAppService>().CreateBatches(new CreateBatchesInput
        {
            FryDeliveryId = order.Id, ClientRequestId = Guid.NewGuid(),
            Batches = new()
            {
                new BatchStockingInput
                {
                    PondId = pondId, PlCount = 90000, StockedAt = DateTime.UtcNow.AddMinutes(-1), AcclimationMinutes = 45, InitialSurvivalEstimatePct = 95,
                    Readings = new()
                    {
                        new() { ParameterCode = ParameterCodes.Temperature, Value = 29m }, new() { ParameterCode = ParameterCodes.Salinity, Value = 20m },
                        new() { ParameterCode = ParameterCodes.PH, Value = 7.8m }, new() { ParameterCode = ParameterCodes.DO, Value = 6m },
                    },
                },
            },
        });
        return stocked.Batches.Single().Id;
    }

    [Fact]
    public async Task Preparation_lime_is_used_from_stock_and_charged_to_the_batch_stocked_from_the_round()
    {
        var ponds = Resolve<PondAppService>();
        var pondId = await ponds.Create(new PondEditDto { PrefixId = PrefixId("GP"), Number = 21, AreaM2 = 1000, MaxDepthM = 1.5m });
        var lotId = await LimeLotAsync("AL-PREP-1", 100m);

        await ponds.AddPreparationEntry(new AddPreparationEntryInput { PondId = pondId, ObservedAt = DateTime.UtcNow.AddDays(-5), Description = "Drained, drying started" });
        var saved = await ponds.AddPreparationEntry(Liming(pondId, lotId, 40m, DateTime.UtcNow.AddDays(-4)));
        LotQty(lotId).ShouldBe(60m);

        // An application needs a quantity; feed is never applied in preparation.
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.AddPreparationEntry(new AddPreparationEntryInput
        {
            PondId = pondId, ObservedAt = DateTime.UtcNow.AddDays(-4), Kind = PreparationEntryKind.Application, Usages = new() { new UsageLineInput { LotId = lotId, Quantity = 0m } },
        }));
        var feedLot = Q(c => c.InventoryLots.IgnoreQueryFilters().First(l => l.Item.Category == InventoryCategory.Feed && l.TenantId == GetTenantId(PilotFarm)).Id);
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.AddPreparationEntry(Liming(pondId, feedLot, 5m, DateTime.UtcNow.AddDays(-4))));

        var round = (await ponds.Get(pondId)).OpenRound;
        round.StockCost.ShouldBe(480m);
        round.Entries.Single(e => e.Id == saved.Id).Usages.Single().Quantity.ShouldBe(40m);

        // Before stocking the cost is on no cycle.
        (await Resolve<ReportAppService>().GetCycleFinance()).PreparationNotStockedCost.ShouldBeGreaterThanOrEqualTo(480m);

        await ponds.MarkPrepared(new Abp.Application.Services.Dto.EntityDto<Guid>(pondId));
        var batchId = await StockAsync(pondId, "HL-PREP-1");
        Q(c => c.StockMovements.IgnoreQueryFilters().Where(m => m.PreparationEntryId == saved.Id).All(m => m.BatchId == batchId)).ShouldBeTrue();

        var finance = (await Resolve<ReportAppService>().GetCycleFinance()).Cycles.SelectMany(c => c.Batches).Single(b => b.BatchId == batchId);
        finance.PreparationCost.ShouldBe(480m);
        finance.OtherStockCost.ShouldBe(0m);
        finance.DirectCost.ShouldBe(finance.FryCost + 480m);

        // After stocking: a correction needs a reason and someone who manages ponds; the batch's cost follows it.
        var edit = new EditPreparationEntryInput
        {
            EntryId = saved.Id, ObservedAt = DateTime.UtcNow.AddDays(-4), Kind = PreparationEntryKind.Application,
            Description = "Broadcast on the dry bottom", Usages = new() { new UsageLineInput { LotId = lotId, Quantity = 50m } },
        };
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.EditPreparationEntry(edit));
        edit.Reason = "Two more bags were spread at the inlet";
        LoginAsPilotTechnician();
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.EditPreparationEntry(edit));
        LoginAsPilotOwner();
        await ponds.EditPreparationEntry(edit);
        LotQty(lotId).ShouldBe(50m);
        (await Resolve<ReportAppService>().GetCycleFinance()).Cycles.SelectMany(c => c.Batches).Single(b => b.BatchId == batchId).PreparationCost.ShouldBe(600m);
        var detail = await ponds.Get(pondId);
        detail.History.ShouldContain(h => h.Description.Contains("Two more bags were spread at the inlet") && h.Description.Contains("Was: Applied:") && h.Description.Contains("lot AL-PREP-1 40 kg"));
        detail.PastRounds.Single().CanEditEntries.ShouldBeTrue();
        detail.PastRounds.Single().EditNeedsReason.ShouldBeTrue();

        // A preparation entry cannot be dated after stocking.
        edit.ObservedAt = DateTime.UtcNow.AddMinutes(1);
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.EditPreparationEntry(edit));

        // Trace and recall include the preparation input.
        var trace = await Resolve<TraceAppService>().GetBatchTrace(batchId);
        trace.PreparationEntryCount.ShouldBe(2);
        var input = trace.PreparationInputs.Single();
        input.LotNumber.ShouldBe("AL-PREP-1");
        input.Quantity.ShouldBe("50 kg");
        input.ItemType.ShouldBe(Q(c => c.InventoryItems.IgnoreQueryFilters().Single(i => i.ProductName == "Agricultural lime").FeedType));
        var recall = await Resolve<TraceAppService>().GetRecall(new GetRecallInput { Source = "stockLot", Id = lotId });
        recall.Batches.Single().BatchId.ShouldBe(batchId);
        recall.Batches.Single().Received.ShouldContain("applied in pond preparation");
        recall.Batches.Single().Received.ShouldStartWith("50 kg");
    }

    [Fact]
    public async Task Removing_an_application_returns_its_stock_and_an_abandoned_round_keeps_its_cost_apart()
    {
        var ponds = Resolve<PondAppService>();
        var pondId = await ponds.Create(new PondEditDto { PrefixId = PrefixId("GP"), Number = 22, AreaM2 = 800, MaxDepthM = 1.5m });
        var lotId = await LimeLotAsync("AL-PREP-2", 50m);
        var first = await ponds.AddPreparationEntry(Liming(pondId, lotId, 10m, DateTime.UtcNow.AddDays(-3)));
        var second = await ponds.AddPreparationEntry(Liming(pondId, lotId, 15m, DateTime.UtcNow.AddDays(-2)));
        LotQty(lotId).ShouldBe(25m);

        await ponds.VoidPreparationEntry(new VoidPreparationEntryInput { EntryId = second.Id, Reason = "Entered twice" });
        LotQty(lotId).ShouldBe(40m);

        var before = (await Resolve<ReportAppService>().GetCycleFinance()).PreparationAbandonedCost;
        await ponds.AbandonPreparation(new PreparationChangeInput { PondId = pondId, Reason = "Liner torn; pond rebuilt" });
        (await Resolve<ReportAppService>().GetCycleFinance()).PreparationAbandonedCost.ShouldBe(before + 120m);

        // An abandoned round is closed for corrections.
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.VoidPreparationEntry(new VoidPreparationEntryInput { EntryId = first.Id, Reason = "x" }));
        Q(c => c.StockMovements.IgnoreQueryFilters().Where(m => m.PreparationEntryId == first.Id).All(m => m.BatchId == null)).ShouldBeTrue();
    }
}
