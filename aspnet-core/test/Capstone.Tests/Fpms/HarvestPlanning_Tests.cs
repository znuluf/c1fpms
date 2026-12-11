using Abp.UI;
using Capstone.Dashboard;
using Capstone.Domain;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.Logbooks.Dto;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.Production.Dto;
using Capstone.ReferenceData;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>
/// DEC-147: per-batch harvest targets, the dashboard's upcoming harvests and harvest readiness. No upcoming date falls
/// before the end of a treatment withdrawal period.
/// </summary>
public class HarvestPlanning_Tests : FpmsTestBase
{
    private static TimeZoneInfo Zone => FarmClock.Resolve(FarmClock.DefaultTimeZone);

    private static DateOnly Today => FarmClock.Today(Zone);

    /// <summary>Sets the seeded stocked batch's targets and replaces its growth samples and treatments with none.</summary>
    private Guid Plan(decimal? targetAbwG, int? maxDays, int doc = 60)
    {
        var id = BatchId(CurrentBatch);
        UsingDbContext(null, c =>
        {
            var batch = c.PondBatches.IgnoreQueryFilters().Single(b => b.Id == id);
            batch.TargetHarvestAbwG = targetAbwG;
            batch.MaxCultureDays = maxDays;
            batch.StockingDate = Today.AddDays(-doc);
            batch.StockedAtUtc = FarmClock.StartOfDayUtc(Today.AddDays(-doc), Zone).AddHours(7);

            var logIds = c.ProductionLogs.IgnoreQueryFilters().Where(l => l.BatchId == id).Select(l => l.Id).ToList();
            c.GrowthSamplingDetails.RemoveRange(c.GrowthSamplingDetails.IgnoreQueryFilters().Where(d => logIds.Contains(d.Id)));
            c.ChemicalApplicationDetails.RemoveRange(c.ChemicalApplicationDetails.IgnoreQueryFilters().Where(d => logIds.Contains(d.Id)));
        });
        return id;
    }

    private Guid AddLog(Guid batchId, LogType type, int daysAgo)
    {
        var tenantId = GetTenantId(PilotFarm);
        var id = Guid.NewGuid();
        UsingDbContext(null, c =>
        {
            var batch = c.PondBatches.IgnoreQueryFilters().Single(b => b.Id == batchId);
            c.ProductionLogs.Add(new ProductionLog
            {
                Id = id, TenantId = tenantId, BatchId = batchId, PondId = batch.PondId, LogType = type,
                ObservedAtUtc = FarmClock.StartOfDayUtc(Today.AddDays(-daysAgo), Zone).AddMinutes(1), ClientRequestId = Guid.NewGuid(),
            });
        });
        return id;
    }

    private void Sample(Guid batchId, int daysAgo, decimal abwG)
    {
        var logId = AddLog(batchId, LogType.GrowthSampling, daysAgo);
        var tenantId = GetTenantId(PilotFarm);
        UsingDbContext(null, c => { c.GrowthSamplingDetails.Add(new GrowthSamplingDetail { Id = logId, TenantId = tenantId, AbwG = abwG }); });
    }

    /// <summary>A treatment ending today, so the earliest safe harvest date is today + the withdrawal days.</summary>
    private void Treatment(Guid batchId, int withdrawalDays)
    {
        var logId = AddLog(batchId, LogType.ChemicalApplication, 0);
        var tenantId = GetTenantId(PilotFarm);
        UsingDbContext(null, c =>
        {
            c.ChemicalApplicationDetails.Add(new ChemicalApplicationDetail
            {
                Id = logId, TenantId = tenantId, Reason = "Test treatment", EndDate = Today, WithdrawalDays = withdrawalDays,
            });
        });
    }

    private async Task<UpcomingHarvestDto> Upcoming(Guid batchId) =>
        (await Resolve<DashboardAppService>().Get()).UpcomingHarvests.SingleOrDefault(h => h.BatchId == batchId);

    private async Task<ReadyToHarvestDto> Ready(Guid batchId) =>
        (await Resolve<HarvestAppService>().GetReadyToHarvest()).SingleOrDefault(h => h.BatchId == batchId);

    // ---------------------------------------------------------------- Harvests' Ready to harvest table (DEC-249)
    [Fact]
    public async Task A_batch_at_its_target_is_ready_to_harvest_today()
    {
        var id = Plan(targetAbwG: 20, maxDays: 120);
        Sample(id, 1, 21);

        var row = await Ready(id);
        row.Readiness.ShouldBe("Ready");
        row.EstimatedDate.ShouldBe(Today);
        row.CurrentAbwG.ShouldBe(21);
        row.SampleDate.ShouldBe(Today.AddDays(-1));
        row.Doc.ShouldNotBeNull();
    }

    [Fact]
    public async Task A_batch_at_its_target_under_a_withdrawal_period_waits_for_it()
    {
        var id = Plan(targetAbwG: 20, maxDays: 120);
        Sample(id, 1, 21);
        Treatment(id, 10);

        var row = await Ready(id);
        row.Readiness.ShouldBe("Withdrawal");
        row.EstimatedDate.ShouldBe(Today.AddDays(10));
        row.DateBasis.ShouldBe("Target ABW reached · withdrawal period");
    }

    [Fact]
    public async Task A_batch_below_its_target_is_growing_and_listed_even_far_from_its_maximum()
    {
        var id = Plan(targetAbwG: 20, maxDays: 120, doc: 30);
        Sample(id, 1, 8);

        var row = await Ready(id);
        row.Readiness.ShouldBe("Growing");
        row.EstimatedDate.ShouldBe(Today.AddDays(90));
        row.DateBasis.ShouldBe("Review by maximum DOC");
        (await Upcoming(id)).ShouldBeNull(); // the Overview shows only the next 30 days
    }

    // ---------------------------------------------------------------- upcoming harvests
    [Fact]
    public async Task A_recent_sample_at_the_target_is_due_today()
    {
        var id = Plan(targetAbwG: 20, maxDays: 120);
        Sample(id, 1, 21);

        var upcoming = await Upcoming(id);
        upcoming.EstimatedDate.ShouldBe(Today);
        upcoming.DateBasis.ShouldBe("Target ABW reached");
    }

    [Fact]
    public async Task A_reached_target_waits_for_the_withdrawal_period()
    {
        var id = Plan(targetAbwG: 20, maxDays: 120);
        Sample(id, 1, 21);
        Treatment(id, 10);

        var upcoming = await Upcoming(id);
        upcoming.EstimatedDate.ShouldBe(Today.AddDays(10));
        upcoming.DateBasis.ShouldBe("Target ABW reached · withdrawal period");
    }

    [Fact]
    public async Task Below_target_abw_uses_maximum_doc_instead_of_linear_growth_projection()
    {
        var id = Plan(targetAbwG: 20, maxDays: 75);
        Sample(id, 11, 10);
        Sample(id, 1, 15); // below target 20 g: linear growth projection is disabled (I-04)

        var upcoming = await Upcoming(id);
        upcoming.EstimatedDate.ShouldBe(Today.AddDays(15));
        upcoming.DateBasis.ShouldBe("Review by maximum DOC");
    }

    [Fact]
    public async Task Below_target_abw_with_longer_withdrawal_period_waits_for_withdrawal_end()
    {
        var id = Plan(targetAbwG: 20, maxDays: 70);
        Sample(id, 11, 10);
        Sample(id, 1, 15);
        Treatment(id, 14);

        var upcoming = await Upcoming(id);
        upcoming.EstimatedDate.ShouldBe(Today.AddDays(14));
        upcoming.DateBasis.ShouldBe("Review by maximum DOC · withdrawal period");
    }

    [Fact]
    public async Task A_maximum_duration_date_waits_for_the_withdrawal_period()
    {
        var id = Plan(targetAbwG: 20, maxDays: 65);
        (await Upcoming(id)).EstimatedDate.ShouldBe(Today.AddDays(5));

        Treatment(id, 12);

        var upcoming = await Upcoming(id);
        upcoming.EstimatedDate.ShouldBe(Today.AddDays(12));
        upcoming.DateBasis.ShouldBe("Review by maximum DOC · withdrawal period");
    }

    [Fact]
    public async Task An_earlier_withdrawal_end_does_not_move_the_date()
    {
        var id = Plan(targetAbwG: null, maxDays: 70);
        Treatment(id, 3);

        var upcoming = await Upcoming(id);
        upcoming.EstimatedDate.ShouldBe(Today.AddDays(10));
        upcoming.DateBasis.ShouldBe("Review by maximum DOC");
    }

    [Fact]
    public async Task A_withdrawal_period_ending_after_30_days_leaves_the_batch_off_the_list()
    {
        var id = Plan(targetAbwG: 20, maxDays: 65);
        Treatment(id, 31);

        (await Upcoming(id)).ShouldBeNull();
    }

    [Fact]
    public async Task A_batch_without_a_maximum_duration_is_not_listed()
    {
        var id = Plan(targetAbwG: 20, maxDays: null);
        Sample(id, 1, 21);

        (await Upcoming(id)).ShouldBeNull();
    }

    // ---------------------------------------------------------------- readiness
    [Theory]
    [InlineData(1, 20, true)]
    [InlineData(7, 20, true)]
    [InlineData(8, 20, false)]
    [InlineData(1, 19.9, false)]
    public async Task Readiness_needs_a_sample_from_the_last_7_days_at_the_batch_target(int daysAgo, double abwG, bool ready)
    {
        var id = Plan(targetAbwG: 20, maxDays: 120);
        Sample(id, daysAgo, (decimal)abwG);

        (await Resolve<BatchAppService>().Get(id)).HarvestReadinessReached.ShouldBe(ready);
        (await Resolve<DashboardAppService>().Get()).HarvestReadinessAlerts.Any(a => a.BatchId == id).ShouldBe(ready);
    }

    [Fact]
    public async Task A_batch_without_a_target_is_never_marked_ready()
    {
        var id = Plan(targetAbwG: null, maxDays: 120);
        Sample(id, 1, 40);

        (await Resolve<BatchAppService>().Get(id)).HarvestReadinessReached.ShouldBeFalse();
        (await Resolve<DashboardAppService>().Get()).HarvestReadinessAlerts.ShouldNotContain(a => a.BatchId == id);
    }

    // ---------------------------------------------------------------- targets
    [Fact]
    public async Task Farm_harvest_defaults_are_saved_and_offered_at_stocking()
    {
        var settings = Resolve<FarmSettingsAppService>();
        var input = await settings.Get();
        input.DefaultHarvestTargetAbwG = 22.5m;
        input.DefaultMaxCultureDays = 105;
        await settings.Update(input);

        var saved = await settings.Get();
        saved.DefaultHarvestTargetAbwG.ShouldBe(22.5m);
        saved.DefaultMaxCultureDays.ShouldBe(105);

        var options = await Resolve<CycleAppService>().GetStockingOptions(new GetStockingOptionsInput());
        options.DefaultHarvestTargetAbwG.ShouldBe(22.5m);
        options.DefaultMaxCultureDays.ShouldBe(105);
    }

    [Theory]
    [InlineData(0.05, 90)]
    [InlineData(61, 90)]
    [InlineData(20, 0)]
    [InlineData(20, 181)]
    public async Task Farm_harvest_defaults_outside_the_limits_are_refused(double abwG, int days)
    {
        var settings = Resolve<FarmSettingsAppService>();
        var input = await settings.Get();
        input.DefaultHarvestTargetAbwG = (decimal)abwG;
        input.DefaultMaxCultureDays = days;

        await ThrowsAny(() => settings.Update(input));
    }

    private BatchStockingInput Stocking(decimal? targetAbwG, int? maxDays) => new()
    {
        PondId = PondId("GP-03"), PlCount = 50000, StockedAt = DateTime.UtcNow.AddMinutes(-1), AcclimationMinutes = 45, InitialSurvivalEstimatePct = 95,
        TargetHarvestAbwG = targetAbwG, MaxCultureDays = maxDays,
        Readings = new List<ReadingInput>
        {
            new() { ParameterCode = ParameterCodes.Temperature, Value = 29m },
            new() { ParameterCode = ParameterCodes.Salinity, Value = 20m },
            new() { ParameterCode = ParameterCodes.PH, Value = 7.8m },
            new() { ParameterCode = ParameterCodes.DO, Value = 6m },
        },
    };

    private async Task<BatchDetailDto> Stock(BatchStockingInput batch)
    {
        var created = await Resolve<CycleAppService>().CreateBatches(new CreateBatchesInput { FryDeliveryId = DeliveryId(NewDelivery), Batches = new() { batch } });
        return await Resolve<BatchAppService>().Get(created.Batches.Single().Id);
    }

    [Fact]
    public async Task A_new_batch_keeps_its_own_targets()
    {
        var batch = await Stock(Stocking(18.5m, 100));

        batch.TargetHarvestAbwG.ShouldBe(18.5m);
        batch.MaxCultureDays.ShouldBe(100);
    }

    [Fact]
    public async Task Stocking_without_targets_takes_the_farm_duration_and_no_target_abw()
    {
        // The API still accepts a batch without a target ABW (older clients); the stocking form requires one.
        var batch = await Stock(Stocking(null, null));

        batch.TargetHarvestAbwG.ShouldBeNull();
        batch.MaxCultureDays.ShouldBe(90);
    }

    [Fact]
    public async Task A_new_batch_keeps_the_culture_plan_it_was_stocked_with()
    {
        // DEC-198: the stepper starts from Farm settings.
        var options = await Resolve<CycleAppService>().GetStockingOptions(new GetStockingOptionsInput());
        options.DefaultPlan.FeedingTimes.ShouldBe((await Resolve<FarmSettingsAppService>().Get()).FeedingTimes);
        options.WaterParameters.ShouldNotBeEmpty();

        // A plan with a bad schedule is refused, naming the pond, and nothing is stocked.
        var bad = Stocking(18m, 90);
        bad.Plan = new CulturePlanDto { FeedingTimes = "07:00", WaterSchedule = new() { new() { Code = ParameterCodes.DO, Times = 9 } } };
        (await Should.ThrowAsync<UserFriendlyException>(() => Resolve<CycleAppService>().CreateBatches(new CreateBatchesInput { FryDeliveryId = DeliveryId(NewDelivery), Batches = new() { bad } })))
            .Message.ShouldStartWith("GP-03");

        // The plan sent is the batch's own, from its stocking day.
        var own = Stocking(18m, 90);
        own.Plan = new CulturePlanDto
        {
            FeedingTimes = "07:00,13:00,19:00", TrayCheckEveryFeeding = true,
            WaterSchedule = new() { new() { Code = ParameterCodes.DO, Times = 2 } },
        };
        var batch = await Stock(own);
        var kept = await Resolve<BatchAppService>().GetCulturePlan(batch.Id);
        kept.FollowsFarmSettings.ShouldBeFalse();
        kept.Versions.Single().EffectiveFrom.ShouldBe(batch.StockingDate.Value);
        kept.Current.FeedingTimes.ShouldBe("07:00,13:00,19:00");
        kept.Current.TrayCheckEveryFeeding.ShouldBeTrue();
        kept.Current.WaterSchedule.Single().Times.ShouldBe(2);
    }

    [Theory]
    [InlineData(61, 90)]
    [InlineData(20, 181)]
    public async Task Stocking_targets_outside_the_limits_are_refused(int abwG, int days)
    {
        await ThrowsAny(() => Stock(Stocking(abwG, days)));
    }

    [Fact]
    public async Task The_retired_harvest_thresholds_are_no_longer_farm_standards()
    {
        var standards = Resolve<FarmStandardsAppService>();

        await Should.ThrowAsync<UserFriendlyException>(() => standards.SetThreshold(new SetThresholdInput { Code = "HarvestReadyAtAbw", Value = 20 }));
        FarmThresholds.Find("HarvestReadyFromDoc").ShouldBeNull();
    }
}
