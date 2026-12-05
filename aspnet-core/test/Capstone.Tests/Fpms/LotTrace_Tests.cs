using Abp.UI;
using Capstone.Domain;
using Capstone.Harvests;
using Capstone.Logbooks;
using Capstone.Logbooks.Dto;
using Capstone.Production;
using Capstone.Reports;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>
/// DEC-84: the trace report for one harvest lot code. It is the batch trace (DEC-72) limited to one harvest: feed up to the
/// harvest day, treatments up to the harvest time with a withdrawal check against the harvest date, and only that
/// harvest's sales, not-sold and not-accounted-for kg. The pilot farm is in Maasim, Sarangani, so its harvests get lot codes.
/// </summary>
public class LotTrace_Tests : FpmsTestBase
{
    private static DateOnly Today => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));

    private TraceAppService Trace => Resolve<TraceAppService>();

    private Guid Customer => Q(c => c.Customers.IgnoreQueryFilters().First(b => b.Name.StartsWith("GenSan")).Id);

    private SaveHarvestInput Harvest(DateTime at, decimal kg) => new()
    {
        BatchId = BatchId(CurrentBatch), HarvestedAt = at, HarvestType = HarvestType.Partial, TotalKg = kg, AbwSampleWeightG = 900, AbwSamplePieces = 100,
    };

    private Task<SaveLogResultDto> Treatment(DateTime at, int withdrawalDays) => Resolve<LogAppService>().Create(new SaveLogInput
    {
        BatchId = BatchId(CurrentBatch), LogType = LogType.ChemicalApplication, ObservedAt = at, ClientRequestId = Guid.NewGuid(),
        ChemicalApplication = new ChemicalApplicationInput { Reason = "Treatment", WithdrawalDays = withdrawalDays, Usages = new() { new() { LotId = LotId(LimeLot), Quantity = 5 } } },
    });

    [Fact]
    public void Typed_lot_codes_are_tidied_before_the_lookup()
    {
        TraceAppService.NormalizeLotCode(" 26-0-24-03-07-02 ").ShouldBe("26-0-24-03-07-02");
        TraceAppService.NormalizeLotCode("26 0 24 03 07 02").ShouldBe("26-0-24-03-07-02");
        TraceAppService.NormalizeLotCode("26–0–24–03–07–02").ShouldBe("26-0-24-03-07-02"); // en dash from a word processor
        TraceAppService.NormalizeLotCode("   ").ShouldBeNull();
    }

    [Fact]
    public async Task An_unknown_or_empty_lot_code_says_so()
    {
        (await Should.ThrowAsync<UserFriendlyException>(() => Trace.GetLotTrace("99-9-99-99-99-99"))).Message.ShouldContain("No harvest has the lot code");
        await Should.ThrowAsync<UserFriendlyException>(() => Trace.GetLotTrace(""));
    }

    [Fact]
    public async Task A_lot_lists_only_its_own_harvest_and_sales()
    {
        var first = await Resolve<TallySheetAppService>().Save(new SaveTallySheetInput
        {
            Harvest = WithCustomer(Harvest(DateTime.UtcNow.AddHours(-3), 120)),
            Sale = new TallySaleInput { PricePerKg = 220, PaymentTerms = "Cash on harvest" },
        });
        var second = await Resolve<HarvestAppService>().Create(Harvest(DateTime.UtcNow.AddHours(-1), 80));
        first.Harvest.LotCode.ShouldNotBeNull();

        var lot = await Trace.GetLotTrace(first.Harvest.LotCode);
        lot.LotCode.ShouldBe(first.Harvest.LotCode);
        lot.LotHarvestId.ShouldBe(first.Harvest.Id);
        lot.BatchCode.ShouldBe(CurrentBatch);
        lot.FrySource.ShouldNotBeNull(); // a lot shares its batch's origin
        lot.Harvests.Single().HarvestId.ShouldBe(first.Harvest.Id);
        lot.HarvestedKg.ShouldBe(120m);
        lot.SoldKg.ShouldBe(120m);
        lot.UnaccountedKg.ShouldBe(0m);
        lot.Sales.ShouldAllBe(s => s.SaleId == first.Sale.Id);

        // The unsold second harvest has its own sheet; the batch sheet still covers both.
        var other = await Trace.GetLotTrace(second.LotCode);
        other.Sales.ShouldBeEmpty();
        other.UnaccountedKg.ShouldBe(80m);
        var batch = await Trace.GetBatchTrace(BatchId(CurrentBatch));
        batch.LotCode.ShouldBeNull();
        batch.Harvests.Select(h => h.HarvestId).ShouldContain(first.Harvest.Id);
        batch.Harvests.Select(h => h.HarvestId).ShouldContain(second.Id);
    }

    [Fact]
    public async Task Feed_given_after_the_harvest_day_is_left_out()
    {
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(DateTime.UtcNow.AddHours(-30), 50));
        var lotBefore = (await Trace.GetLotTrace(harvest.LotCode)).FeedLots.Sum(l => l.Kg);
        var batchBefore = (await Trace.GetBatchTrace(BatchId(CurrentBatch))).FeedLots.Sum(l => l.Kg);

        await Resolve<FeedingAppService>().Save(new SaveFeedingSessionInput
        {
            BatchId = BatchId(CurrentBatch), FeedDate = Today, Session = 2, ClientRequestId = Guid.NewGuid(),
            Lines = new() { new() { LotId = LotId(FeedLot), Kg = 25m } },
        });

        var lot = await Trace.GetLotTrace(harvest.LotCode);
        lot.LotHarvestDate.ShouldNotBeNull();
        lot.LotHarvestDate.Value.ShouldBeLessThan(Today);
        lot.FeedLots.Sum(l => l.Kg).ShouldBe(lotBefore);
        lot.FeedLots.ShouldAllBe(l => l.LastFedOn == null || l.LastFedOn <= lot.LotHarvestDate);
        (await Trace.GetBatchTrace(BatchId(CurrentBatch))).FeedLots.Sum(l => l.Kg).ShouldBe(batchBefore + 25m);
    }

    [Fact]
    public async Task Treatments_stop_at_the_harvest_and_an_unfinished_withdrawal_is_flagged()
    {
        await Treatment(DateTime.UtcNow.AddHours(-30), withdrawalDays: 7); // still withdrawing at harvest
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(DateTime.UtcNow.AddHours(-2), 60));
        await Treatment(DateTime.UtcNow.AddMinutes(-30), withdrawalDays: 3);            // after the harvest: not in this lot

        var lot = await Trace.GetLotTrace(harvest.LotCode);
        lot.Treatments.ShouldAllBe(t => t.Date <= lot.LotHarvestDate);
        lot.Treatments.ShouldNotContain(t => t.WithdrawalDays == 3);
        var flagged = lot.Treatments.Where(t => t.WithdrawalNotMet).ToList();
        flagged.ShouldContain(t => t.WithdrawalDays == 7);
        flagged.ShouldAllBe(t => t.EarliestSafeHarvestDate > lot.LotHarvestDate);
        lot.WithdrawalNotMetCount.ShouldBe(flagged.Count);

        // The batch sheet keeps every treatment and does not run the per-lot check.
        var batch = await Trace.GetBatchTrace(BatchId(CurrentBatch));
        batch.Treatments.ShouldContain(t => t.WithdrawalDays == 3);
        batch.WithdrawalNotMetCount.ShouldBe(0);
    }

    [Fact]
    public async Task A_trace_starts_from_any_link_and_a_recall_lists_the_lots_and_customers()
    {
        // DEC-199: a low DO reading the hour before the harvest shows in the lot's completeness check.
        await Resolve<LogAppService>().Create(new SaveLogInput
        {
            BatchId = BatchId(CurrentBatch), LogType = LogType.WaterQuality, ObservedAt = DateTime.UtcNow.AddHours(-4), ClientRequestId = Guid.NewGuid(),
            Readings = new() { new() { ParameterCode = ReferenceData.ParameterCodes.DO, Value = 3.2m } },
        });
        var sold = await Resolve<TallySheetAppService>().Save(new SaveTallySheetInput
        {
            Harvest = WithCustomer(Harvest(DateTime.UtcNow.AddHours(-3), 90)),
            Sale = new TallySaleInput { PricePerKg = 220, PaymentTerms = "Cash on harvest" },
        });
        var code = sold.Harvest.LotCode;
        var lot = await Trace.GetLotTrace(code);
        lot.WaterOutOfRangeBeforeHarvest.ShouldBeGreaterThan(0);
        lot.Harvests.Single().QualityChecked.ShouldBeFalse();

        // From a lot code, a dispatch receipt, a feed lot number, or a pond.
        (await Trace.Search(code.Substring(0, 8))).ShouldContain(r => r.Kind == "lot" && r.LotCode == code);
        var receipt = sold.Sale.DispatchReceiptNo;
        if (!string.IsNullOrWhiteSpace(receipt))
        {
            (await Trace.Search(receipt)).ShouldContain(r => r.Kind == "dispatch" && r.LotCode == code);
        }

        var feed = (await Trace.Search("FG-0601")).First(r => r.Kind == "stockLot");
        (await Trace.Search(CurrentBatch)).ShouldContain(r => r.Kind == "batch");
        await Should.ThrowAsync<UserFriendlyException>(() => Trace.Search("x"));

        // A feed lot fed to the batch reaches this harvest and its customer.
        var recall = await Trace.GetRecall(new Capstone.Reports.Dto.GetRecallInput { Source = "stockLot", Id = feed.Id.Value });
        recall.Batches.ShouldContain(b => b.BatchCode == CurrentBatch);
        recall.Lots.ShouldContain(l => l.LotCode == code && l.SoldKg == 90m);
        recall.Customers.ShouldContain(c => c.LotCode == code && c.CustomerName.StartsWith("GenSan"));

        // A fry delivery reaches every harvest of the batches stocked from it.
        var delivery = Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.BatchCode == CurrentBatch).Select(b => b.Cycle.FryDeliveryId).First());
        var fry = await Trace.GetRecall(new Capstone.Reports.Dto.GetRecallInput { Source = "fryDelivery", Id = delivery });
        fry.Lots.ShouldContain(l => l.LotCode == code);
        fry.HarvestedKg.ShouldBe(fry.SoldKg + fry.NotSoldKg + fry.UnaccountedKg);
        await Should.ThrowAsync<UserFriendlyException>(() => Trace.GetRecall(new Capstone.Reports.Dto.GetRecallInput { Source = "nope", Id = delivery }));
    }

    private SaveHarvestInput WithCustomer(SaveHarvestInput input)
    {
        input.CustomerId = Customer;
        input.WeighedBy = WeighedBy.Customer;
        return input;
    }
}
