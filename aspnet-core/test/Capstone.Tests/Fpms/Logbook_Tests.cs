using Abp.Authorization;
using Abp.UI;
using Capstone.Alerts;
using Capstone.Domain;
using Capstone.Farms;
using Capstone.Inventory;
using Capstone.Logbooks;
using Capstone.Logbooks.Dto;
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

/// <summary>Step D, operations: numbered feeding sessions (DEC-61), logs, warnings and voids (AC-11, AC-12, AC-20).</summary>
public class Logbook_Tests : FpmsTestBase
{
    private static DateOnly Today => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));

    private SaveFeedingSessionInput Session(decimal kg, int time = 1, DateOnly? day = null, Guid? requestId = null) => new()
    {
        BatchId = BatchId(CurrentBatch), FeedDate = day ?? Today, Session = time, ClientRequestId = requestId ?? Guid.NewGuid(),
        Lines = new() { new() { LotId = LotId(FeedLot), Kg = kg } },
    };

    /// <summary>Sets the current batch's culture plan from today (DEC-198), starting from what it follows now.</summary>
    private async Task SetPlanFromToday(Action<CulturePlanDto> change)
    {
        var batches = Resolve<BatchAppService>();
        var current = (await batches.GetCulturePlan(BatchId(CurrentBatch))).Current;
        change(current);
        await batches.ChangeCulturePlan(new ChangeCulturePlanInput { BatchId = BatchId(CurrentBatch), EffectiveFrom = Today, Plan = current });
    }

    private SaveLogInput Log(LogType type) => new()
    {
        BatchId = BatchId(CurrentBatch), LogType = type, ObservedAt = DateTime.UtcNow.AddMinutes(-5), ClientRequestId = Guid.NewGuid(),
    };

    // ---------------------------------------------------------------- feeding sessions (AC-11)
    [Fact]
    public async Task Feeding_session_draws_stock_and_updates_cumulative_feed()
    {
        var before = LotQty(LotId(FeedLot));
        LoginAsPilotTechnician();
        var result = await Resolve<FeedingAppService>().Save(Session(25m));

        result.Warnings.ShouldBeEmpty();
        result.Session.Kg.ShouldBe(25m);
        result.Session.RecordedBy.ShouldBe("Tomas Technician");
        result.Indicators.CumulativeFeedKg.ShouldBe(325m); // 300 seeded + 25
        LotQty(LotId(FeedLot)).ShouldBe(before - 25m);
        Q(c => c.StockMovements.IgnoreQueryFilters().Count(m => m.FeedingSessionId == result.Session.Id && m.Type == StockMovementType.Usage)).ShouldBe(1);
    }

    // ---------------------------------------------------------------- optional time of feeding (DEC-71, AC-40)
    [Fact]
    public async Task Time_fed_is_optional_validated_cleared_for_not_fed_and_kept_on_correction()
    {
        var feeding = Resolve<FeedingAppService>();
        var input = Session(20m);
        input.FedAtTime = " 06:30 ";
        var saved = await feeding.Save(input);
        saved.Session.FedAtTime.ShouldBe("06:30");

        var again = Session(22m);
        again.FedAtTime = "07:15";
        (await feeding.Save(again)).Session.FedAtTime.ShouldBe("07:15");

        var blank = Session(22m);
        (await feeding.Save(blank)).Session.FedAtTime.ShouldBeNull();

        var bad = Session(22m);
        bad.FedAtTime = "25:99";
        await Should.ThrowAsync<UserFriendlyException>(() => feeding.Save(bad));

        var notFed = Session(0m, 2);
        notFed.Status = FeedingStatus.NotFed;
        notFed.Lines = new();
        notFed.FedAtTime = "16:00";
        (await feeding.Save(notFed)).Session.FedAtTime.ShouldBeNull();
    }

    // ---------------------------------------------------------------- trace report (DEC-72, AC-41)
    [Fact]
    public async Task Trace_report_lists_the_fry_source_and_the_feed_lot_used()
    {
        await Resolve<FeedingAppService>().Save(Session(25m));
        var trace = await Resolve<Capstone.Reports.TraceAppService>().GetBatchTrace(BatchId(CurrentBatch));

        trace.BatchCode.ShouldBe(CurrentBatch);
        trace.FrySource.ShouldNotBeNull();
        trace.FeedLots.ShouldNotBeEmpty();
        trace.FeedLots.Sum(l => l.Kg).ShouldBeGreaterThanOrEqualTo(25m);
        trace.FeedingSessionsFed.ShouldBeGreaterThan(0);
    }

    [Fact]
    public async Task Saving_the_same_day_and_session_again_updates_it_with_reversing_movements()
    {
        var feeding = Resolve<FeedingAppService>();
        var before = LotQty(LotId(FeedLot));
        var first = await feeding.Save(Session(25m));
        var second = await feeding.Save(Session(30m));

        second.WasUpdate.ShouldBeTrue();
        second.Session.Id.ShouldBe(first.Session.Id);
        second.Session.Kg.ShouldBe(30m);
        second.Indicators.CumulativeFeedKg.ShouldBe(330m);
        LotQty(LotId(FeedLot)).ShouldBe(before - 30m);
        Q(c => c.StockMovements.IgnoreQueryFilters().Count(m => m.FeedingSessionId == first.Session.Id)).ShouldBe(3); // usage, reversal, new usage
        Q(c => c.FeedingSessions.IgnoreQueryFilters().Count(s => s.BatchId == first.Session.BatchId && s.FeedDate == Today && !s.IsDeleted)).ShouldBe(1);
    }

    [Fact]
    public async Task A_session_can_draw_from_several_lots()
    {
        var feedItem = Q(c => c.InventoryItems.IgnoreQueryFilters().Single(i => i.ProductName == "Shrimp Grower #3").Id);
        var receipt = await Resolve<InventoryAppService>().RecordReceipt(new RecordReceiptInput
        {
            ItemId = feedItem, LotNumber = "FG-1022", ReceivedDate = Today, Quantity = 500, UnitCost = 80, Supplier = "Feed Dealer",
        });
        var input = Session(10m);
        input.Lines.Add(new FeedingLineInput { LotId = receipt.LotId, Kg = 5m });
        var result = await Resolve<FeedingAppService>().Save(input);
        result.Session.Kg.ShouldBe(15m);
        result.Session.Lines.Count.ShouldBe(2);
        LotQty(receipt.LotId).ShouldBe(495m);
    }

    [Fact]
    public async Task Resubmitting_the_same_client_request_id_does_not_duplicate()
    {
        var requestId = Guid.NewGuid();
        var feeding = Resolve<FeedingAppService>();
        var first = await feeding.Save(Session(10m, requestId: requestId));
        var second = await feeding.Save(Session(10m, requestId: requestId));
        second.WasDuplicate.ShouldBeTrue();
        second.Session.Id.ShouldBe(first.Session.Id);
        Q(c => c.StockMovements.IgnoreQueryFilters().Count(m => m.FeedingSessionId == first.Session.Id)).ShouldBe(1);
    }

    [Fact]
    public async Task Stock_shortfall_warns_saves_and_flags_the_lot()
    {
        // Lot FG-0601: 5,000 received − 3,300 used = 1,700 kg on hand.
        var feeding = Resolve<FeedingAppService>();
        await feeding.Save(Session(1000m, 1));
        var pm = await feeding.Save(Session(800m, 2));
        pm.Warnings.ShouldContain(w => w.Kind == "Stock");
        Q(c => c.InventoryLots.IgnoreQueryFilters().Single(l => l.LotNumber == FeedLot).NeedsReconciliation).ShouldBeTrue();
        LotQty(LotId(FeedLot)).ShouldBe(-100m);
        // DEC-49: entry checks warn inline only; no notification is raised.
        Q(c => c.FarmNotifications.IgnoreQueryFilters().Any(n => n.Type == FarmNotificationType.NegativeStock || n.Type == FarmNotificationType.LowStock)).ShouldBeFalse();
    }

    [Fact]
    public async Task A_flagged_lot_is_marked_reconciled_only_after_its_stock_is_adjusted()
    {
        var feeding = Resolve<FeedingAppService>();
        await feeding.Save(Session(1000m, 1));
        await feeding.Save(Session(800m, 2)); // −100 kg on hand, flagged
        var lotId = LotId(FeedLot);
        LoginAsPilotOwner();
        var inventory = Resolve<InventoryAppService>();

        // DEC-237: still below zero, so the flag stays.
        var refused = await Should.ThrowAsync<UserFriendlyException>(() => inventory.ClearReconciliationFlag(new Capstone.Common.IdInput { Id = lotId }));
        refused.Message.ShouldContain("Adjust stock");
        Q(c => c.InventoryLots.IgnoreQueryFilters().Single(l => l.Id == lotId).NeedsReconciliation).ShouldBeTrue();

        // The count is recorded as an adjustment back to zero, then the flag can be cleared.
        await inventory.RecordAdjustment(new RecordAdjustmentInput { LotId = lotId, Quantity = 100m, Reason = "Stock count: bags were short-weighted" });
        await inventory.ClearReconciliationFlag(new Capstone.Common.IdInput { Id = lotId });
        Q(c => c.InventoryLots.IgnoreQueryFilters().Single(l => l.Id == lotId).NeedsReconciliation).ShouldBeFalse();
    }

    [Fact]
    public async Task Flagged_lots_are_listed_by_close_check_and_marked_on_the_trace_report()
    {
        var feeding = Resolve<FeedingAppService>();
        await feeding.Save(Session(1000m, 1));
        await feeding.Save(Session(800m, 2)); // takes the lot below zero and flags it
        var batchId = BatchId(CurrentBatch);

        var check = await Resolve<BatchAppService>().GetCloseCheck(batchId);
        check.FlaggedLots.ShouldContain(l => l.LotNumber == FeedLot);

        var trace = await Resolve<Capstone.Reports.TraceAppService>().GetBatchTrace(batchId);
        trace.FeedLots.Single(l => l.LotNumber == FeedLot).NeedsReconciliation.ShouldBeTrue();
    }

    [Fact]
    public async Task Feeding_rules_reject_bad_amounts_dates_and_lots()
    {
        var feeding = Resolve<FeedingAppService>();
        await ThrowsAny(() => feeding.Save(Session(1001m)));
        await ThrowsAny(() => feeding.Save(Session(0m)));
        await Should.ThrowAsync<UserFriendlyException>(() => feeding.Save(Session(10m, day: Today.AddDays(1))));
        await Should.ThrowAsync<UserFriendlyException>(() => feeding.Save(Session(10m, day: new DateOnly(2026, 9, 1)))); // before stocking
        var lime = Session(10m);
        lime.Lines = new() { new() { LotId = LotId(LimeLot), Kg = 10m } };
        await Should.ThrowAsync<UserFriendlyException>(() => feeding.Save(lime));
    }

    [Fact]
    public async Task More_than_three_times_the_recent_average_warns()
    {
        var feeding = Resolve<FeedingAppService>();
        await feeding.Save(Session(10m, 1, Today.AddDays(-1)));
        await feeding.Save(Session(10m, 2, Today.AddDays(-1)));
        var big = await feeding.Save(Session(40m));
        big.Warnings.ShouldContain(w => w.Kind == "Feeding");
    }

    [Fact]
    public async Task Owner_voids_a_session_and_its_feed_returns_to_stock()
    {
        var feeding = Resolve<FeedingAppService>();
        var before = LotQty(LotId(FeedLot));
        var saved = await feeding.Save(Session(20m));

        LoginAsPilotTechnician();
        await Should.ThrowAsync<AbpAuthorizationException>(() => feeding.Void(new VoidInput { Id = saved.Session.Id, Reason = "x" }));
        await Should.ThrowAsync<UserFriendlyException>(() => feeding.Save(Session(21m))); // recorded by the Owner

        LoginAsPilotOwner();
        await feeding.Void(new VoidInput { Id = saved.Session.Id, Reason = "Entered on the wrong pond" });
        LotQty(LotId(FeedLot)).ShouldBe(before);
        (await feeding.GetList(new GetFeedingSessionsInput { BatchId = BatchId(CurrentBatch) })).Items.ShouldNotContain(s => s.Id == saved.Session.Id);
        Q(c => c.FeedingSessions.IgnoreQueryFilters().Single(s => s.Id == saved.Session.Id).VoidReason).ShouldBe("Entered on the wrong pond");

        // Re-entry after a void is allowed.
        (await feeding.Save(Session(20m))).Session.Id.ShouldNotBe(saved.Session.Id);
    }

    [Fact]
    public async Task Feeding_sheet_lists_open_batches_and_saves_several_sessions()
    {
        var feeding = Resolve<FeedingAppService>();
        var sheet = await feeding.GetSheet(new GetFeedingSheetInput { CycleId = CycleId("C-2026-01"), FeedDate = Today });
        sheet.Rows.Select(r => r.BatchCode).ShouldBe(new[] { CurrentBatch }); // the reference batch had its Total harvest on 8 Sep (DEC-51)
        (await feeding.GetSheet(new GetFeedingSheetInput { CycleId = CycleId("C-2026-01"), FeedDate = new DateOnly(2026, 9, 8) })).Rows.Select(r => r.BatchCode).ShouldBe(new[] { ReferenceBatch });

        var results = await feeding.SaveSheet(new SaveFeedingSheetInput { Sessions = new() { Session(8m, 1), Session(9m, 2) } });
        results.Count.ShouldBe(2);
        results.Last().Indicators.CumulativeFeedKg.ShouldBe(317m);
        (await feeding.GetSheet(new GetFeedingSheetInput { CycleId = CycleId("C-2026-01"), FeedDate = Today })).Rows.Single(r => r.BatchCode == CurrentBatch).Sessions[1].Kg.ShouldBe(9m);
    }

    // ---------------------------------------------------------------- water quality (AC-12)
    [Fact]
    public async Task Water_schedule_names_the_parameters_still_due_today()
    {
        var settings = Resolve<FarmSettingsAppService>();
        (await settings.Get()).WaterParameters.ShouldContain(p => p.Code == ParameterCodes.DO);
        await SetPlanFromToday(p => p.WaterSchedule = new()
        {
            new() { Code = ParameterCodes.DO, Times = 2 },
            new() { Code = ParameterCodes.Salinity, Times = 1 },
            new() { Code = ParameterCodes.Tan, Times = 2, PeriodDays = 7 },
        });
        (await Resolve<BatchAppService>().GetCulturePlan(BatchId(CurrentBatch))).Current.WaterSchedule.Count.ShouldBe(3);

        async Task<DailyLogCellDto> TodayCell() =>
            (await Resolve<FeedingAppService>().GetDailyStatus(new GetDailyLogStatusInput { Days = 1 })).Rows.Single(r => r.BatchCode == CurrentBatch).Days.Single();

        var logs = Resolve<LogAppService>();
        var first = Log(LogType.WaterQuality);
        first.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 5.5m } };
        await logs.Create(first);
        var day = await TodayCell();
        day.Water.ShouldBe(DailyCellStatus.Blank);
        day.WaterMissing.ShouldContain("DO (2nd reading)");
        day.WaterMissing.ShouldContain("salinity");

        var second = Log(LogType.WaterQuality);
        second.ObservedAt = DateTime.UtcNow.AddMinutes(-1);
        second.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 5.8m }, new() { ParameterCode = ParameterCodes.Salinity, Value = 18m } };
        await logs.Create(second);
        day = await TodayCell();
        day.WaterMissing.ShouldNotContain(m => m.StartsWith("DO") || m == "salinity");

        // A parameter scheduled twice is refused, and so is more than one reading a day over a week.
        var current = await settings.Get();
        current.WaterSchedule = new() { new() { Code = ParameterCodes.DO }, new() { Code = ParameterCodes.DO } };
        await Should.ThrowAsync<UserFriendlyException>(() => settings.Update(current));
        current.WaterSchedule = new() { new() { Code = ParameterCodes.DO, Times = 8, PeriodDays = 7 } };
        await Should.ThrowAsync<UserFriendlyException>(() => settings.Update(current));
        current.WaterSchedule = new() { new() { Code = ParameterCodes.DO, Times = 9 } };
        await Should.ThrowAsync<UserFriendlyException>(() => settings.Update(current));
    }

    [Fact]
    public async Task A_feeding_fed_without_its_scheduled_tray_check_is_a_gap()
    {
        await SetPlanFromToday(p => p.TrayCheckEveryFeeding = true);

        async Task<DailyLogCellDto> TodayCell() =>
            (await Resolve<FeedingAppService>().GetDailyStatus(new GetDailyLogStatusInput { Days = 1 })).Rows.Single(r => r.BatchCode == CurrentBatch).Days.Single();

        var feeding = Resolve<FeedingAppService>();
        await feeding.Save(Session(5m, 1));
        await feeding.Save(Session(5m, 2));
        (await TodayCell()).TrayMissing.ShouldBe(new List<int> { 1, 2 });

        var checkedOne = Session(5m, 1);
        checkedOne.TrayLeftovers = new List<int?> { 0 };
        await feeding.Save(checkedOne);
        var checkedTwo = Session(5m, 2);
        checkedTwo.TrayLeftovers = new List<int?> { 0, 10 };
        await feeding.Save(checkedTwo);
        (await TodayCell()).TrayMissing.ShouldBeEmpty();

        // With the setting off, a feeding without a tray check is not a gap.
        await SetPlanFromToday(p => p.TrayCheckEveryFeeding = false);
        await feeding.Save(Session(5m, 3));
        (await TodayCell()).TrayMissing.ShouldBeEmpty();
    }

    [Fact]
    public async Task A_settings_change_does_not_rewrite_a_running_batch_and_a_plan_change_applies_from_its_day()
    {
        var batches = Resolve<BatchAppService>();
        var id = BatchId(CurrentBatch);
        (await batches.GetCulturePlan(id)).FollowsFarmSettings.ShouldBeTrue(); // stocked before plans were kept

        async Task<DailyLogCellDto> Cell(DateOnly day) =>
            (await Resolve<FeedingAppService>().GetDailyStatus(new GetDailyLogStatusInput { EndDate = day, Days = 1 })).Rows.Single(r => r.BatchCode == CurrentBatch).Days.Single();
        var yesterday = Today.AddDays(-1);
        var before = (await Cell(yesterday)).Feedings.Count;

        // A farm-wide change: the batch keeps the plan it had, so yesterday is judged as before.
        var settings = Resolve<FarmSettingsAppService>();
        var s = await settings.Get();
        s.FeedingTimes = "05:00,08:00,11:00,14:00,17:00,20:00";
        s.TrayCheckEveryFeeding = true;
        s.RunningBatchCount.ShouldBeGreaterThan(0);
        await settings.Update(s);
        var plan = await batches.GetCulturePlan(id);
        plan.FollowsFarmSettings.ShouldBeFalse();
        plan.Current.TrayCheckEveryFeeding.ShouldBeFalse();
        (await Cell(yesterday)).Feedings.Count.ShouldBe(before);
        (await Cell(Today)).Feedings.Count.ShouldBe(before);

        // Applied to running batches, the new settings start tomorrow.
        s = await settings.Get();
        s.ApplyToRunningBatches = true;
        await settings.Update(s);
        plan = await batches.GetCulturePlan(id);
        plan.Upcoming.ShouldNotBeNull();
        plan.Upcoming.EffectiveFrom.ShouldBe(Today.AddDays(1));
        plan.Upcoming.TrayCheckEveryFeeding.ShouldBeTrue();
        (await Cell(Today)).Feedings.Count.ShouldBe(before);

        // A change from a past day is refused; past days keep their plan.
        var change = new ChangeCulturePlanInput { BatchId = id, EffectiveFrom = yesterday, Plan = plan.Current };
        await Should.ThrowAsync<UserFriendlyException>(() => batches.ChangeCulturePlan(change));

        // A change from today replaces tomorrow's: the plan from today on is the one just set.
        change.EffectiveFrom = Today;
        change.Plan.FeedingTimes = "06:00,12:00,18:00";
        await batches.ChangeCulturePlan(change);
        plan = await batches.GetCulturePlan(id);
        plan.Upcoming.ShouldBeNull();
        plan.Current.FeedingTimes.ShouldBe("06:00,12:00,18:00");
        (await Cell(Today)).Feedings.Count.ShouldBe(3);
        (await Cell(yesterday)).Feedings.Count.ShouldBe(before);
    }

    [Fact]
    public void Water_schedule_periods_follow_the_days_of_culture()
    {
        // Weeks are the batch's weeks of culture: DOC 0 (the stocking day) to 6, 7 to 13...
        WaterSchedule.PeriodOf(0, 7).ShouldBe((0, 6));
        WaterSchedule.PeriodOf(6, 7).ShouldBe((0, 6));
        WaterSchedule.PeriodOf(9, 7).ShouldBe((7, 13));
        WaterSchedule.PeriodOf(5, 1).ShouldBe((5, 5));
        WaterSchedule.Describe(new WaterScheduleItem { Times = 2 }).ShouldBe("Twice a day");
        WaterSchedule.Describe(new WaterScheduleItem { Times = 3, PeriodDays = 7 }).ShouldBe("3 times a week");
        WaterSchedule.Describe(new WaterScheduleItem { Times = 1, PeriodDays = 14 }).ShouldBe("Once every 2 weeks");
        WaterSchedule.IsValid(4, 1).ShouldBeTrue();
        WaterSchedule.IsValid(7, 7).ShouldBeTrue();
        WaterSchedule.IsValid(8, 7).ShouldBeFalse();
        WaterSchedule.Read("[{\"Code\":\"DO\",\"Times\":0,\"PeriodDays\":1}]").ShouldBeEmpty();
    }

    [Fact]
    public async Task Out_of_range_water_quality_is_saved_flagged_and_summarised_per_pond_per_day_without_a_notification()
    {
        var logs = Resolve<LogAppService>();
        var input = Log(LogType.WaterQuality);
        input.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 3.9m }, new() { ParameterCode = ParameterCodes.PH, Value = 7.9m } };
        var result = await logs.Create(input);
        result.Log.HasOutOfRange.ShouldBeTrue();
        var doReading = result.Log.Measurements.Single(m => m.ParameterCode == ParameterCodes.DO);
        doReading.Side.ShouldBe(ReadingSide.Low);
        doReading.Recommendation.ShouldNotBeNullOrWhiteSpace();
        result.Log.Measurements.Single(m => m.ParameterCode == ParameterCodes.PH).IsOutOfRange.ShouldBeFalse();
        result.Warnings.Single().Message.ShouldContain("Recommendation");

        var again = Log(LogType.WaterQuality);
        again.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.PH, Value = 9.2m } };
        await logs.Create(again);
        Q(c => c.FarmNotifications.IgnoreQueryFilters().Any(n => n.Type == FarmNotificationType.WaterQualityAlert)).ShouldBeFalse(); // DEC-49

        // Daily log status shows the alert in words and marks the day the reading was out of range (DEC-103).
        var row = (await Resolve<FeedingAppService>().GetDailyStatus(new GetDailyLogStatusInput { Days = 7 })).Rows.Single(r => r.BatchCode == CurrentBatch);
        row.WaterAlert.ShouldNotBeNullOrWhiteSpace();
        row.WaterAlertLogId.ShouldNotBeNull();
        row.Days.Single(d => d.Date == row.WaterAlertDate).WaterOutOfRange.ShouldBeTrue();

        var dashboard = await Resolve<Dashboard.DashboardAppService>().Get();
        var alert = dashboard.WaterQualityAlerts.Single(a => a.LogIds.Contains(result.Log.Id));
        alert.Readings.Count.ShouldBe(2); // one alert for the pond and day, listing both out-of-range readings
        alert.Readings.ShouldContain(r => r.Contains("(low;"));
    }

    [Fact]
    public async Task Water_alerts_record_action_and_resolve_only_after_a_later_matching_reading()
    {
        var logs = Resolve<LogAppService>();
        var observedAt = DateTime.UtcNow.AddMinutes(-30);
        var input = Log(LogType.WaterQuality);
        input.ObservedAt = observedAt;
        input.Readings = new List<ReadingInput>
        {
            new() { ParameterCode = ParameterCodes.DO, Value = 3.9m },
            new() { ParameterCode = ParameterCodes.PH, Value = 9.2m },
        };
        var saved = await logs.Create(input);

        LoginAsPilotTechnician();
        var acted = await logs.RecordWaterQualityAction(new RecordWaterQualityActionInput
        {
            LogId = saved.Log.Id,
            Note = "Increased aeration and checked the probe.",
        });
        var actedDo = acted.Measurements.Single(m => m.ParameterCode == ParameterCodes.DO);
        actedDo.AlertStatus.ShouldBe("Action taken");
        actedDo.ActionTakenAtUtc.ShouldNotBeNull();
        actedDo.ActionTakenBy.ShouldBe("Tomas Technician");
        actedDo.ActionNote.ShouldBe("Increased aeration and checked the probe.");

        var followUp = Log(LogType.WaterQuality);
        followUp.ObservedAt = observedAt.AddMinutes(10);
        followUp.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 5.2m } };
        var savedFollowUp = await logs.Create(followUp);

        var updated = await logs.Get(saved.Log.Id);
        var resolvedDo = updated.Measurements.Single(m => m.ParameterCode == ParameterCodes.DO);
        resolvedDo.AlertStatus.ShouldBe("Resolved");
        resolvedDo.ResolvedAtUtc.ShouldBe(savedFollowUp.Log.ObservedAtUtc);
        resolvedDo.ResolvedBy.ShouldBe("Tomas Technician");
        resolvedDo.ResolutionLogId.ShouldBe(savedFollowUp.Log.Id);
        updated.Measurements.Single(m => m.ParameterCode == ParameterCodes.PH).AlertStatus.ShouldBe("Action taken");

        var dashboard = await Resolve<Dashboard.DashboardAppService>().Get();
        var active = dashboard.WaterQualityAlerts.Single(a => a.LogIds.Contains(saved.Log.Id));
        active.AlertStatus.ShouldBe("Action taken");
        active.Readings.Count.ShouldBe(1);
        active.Readings.Single().ShouldContain("pH");
        active.Readings.ShouldNotContain(r => r.Contains("DO "));
    }

    [Fact]
    public async Task Recording_action_on_one_water_entry_does_not_change_another_entry()
    {
        var logs = Resolve<LogAppService>();
        var observedAt = DateTime.UtcNow.AddMinutes(-30);
        var firstInput = Log(LogType.WaterQuality);
        firstInput.ObservedAt = observedAt;
        firstInput.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 3.9m } };
        var first = await logs.Create(firstInput);

        var secondInput = Log(LogType.WaterQuality);
        secondInput.ObservedAt = observedAt;
        secondInput.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.PH, Value = 9.2m } };
        var second = await logs.Create(secondInput);

        LoginAsPilotTechnician();
        await logs.RecordWaterQualityAction(new RecordWaterQualityActionInput
        {
            LogId = first.Log.Id,
            Note = "Increased aeration.",
        });

        (await logs.Get(first.Log.Id)).Measurements.Single().AlertStatus.ShouldBe("Action taken");
        (await logs.Get(second.Log.Id)).Measurements.Single().AlertStatus.ShouldBe("Open");
    }

    [Fact]
    public async Task Water_alerts_end_when_the_shrimp_leave_the_pond_and_return_if_that_harvest_is_voided()
    {
        // DEC-254: no follow-up reading is possible once the pond is harvested, so its alert stops being Open.
        var logs = Resolve<LogAppService>();
        var input = Log(LogType.WaterQuality);
        input.ObservedAt = DateTime.UtcNow.AddHours(-3);
        input.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 3.9m } };
        var saved = await logs.Create(input);
        (await logs.Get(saved.Log.Id)).Measurements.Single().AlertStatus.ShouldBe("Open");

        var harvest = await Resolve<Harvests.HarvestAppService>().Create(new Harvests.SaveHarvestInput
        {
            BatchId = BatchId(CurrentBatch), HarvestedAt = DateTime.UtcNow.AddHours(-2), HarvestType = Harvests.HarvestType.Total, PondEmptiedConfirmed = true,
            TotalKg = 1, AbwSampleWeightG = 5002, AbwSamplePieces = 414,
            Crates = Enumerable.Repeat(30m, 16).Append(23m).Select(kg => new Harvests.CrateInput { Kg = kg }).ToList(),
        });

        (await logs.Get(saved.Log.Id)).Measurements.Single().AlertStatus.ShouldBe("Ended");
        (await Resolve<Dashboard.DashboardAppService>().Get()).WaterQualityAlerts.ShouldNotContain(a => a.LogIds.Contains(saved.Log.Id));
        var refused = await Should.ThrowAsync<UserFriendlyException>(() => logs.RecordWaterQualityAction(new RecordWaterQualityActionInput { LogId = saved.Log.Id, Note = "Aerated." }));
        refused.Message.ShouldContain("ended when the shrimp left");

        // Worked out when read, never stored: voiding the Final harvest puts the shrimp back, and the alert is Open again.
        await Resolve<Harvests.HarvestAppService>().Void(new Harvests.VoidHarvestInput { Id = harvest.Id, Reason = "Recorded on the wrong pond.", RowVersion = harvest.RowVersion });
        (await logs.Get(saved.Log.Id)).Measurements.Single().AlertStatus.ShouldBe("Open");
        (await Resolve<Dashboard.DashboardAppService>().Get()).WaterQualityAlerts.ShouldContain(a => a.LogIds.Contains(saved.Log.Id));
    }

    [Fact]
    public async Task Unresolved_water_alerts_remain_on_the_dashboard_after_seven_days()
    {
        var zone = FarmClock.Resolve(FarmClock.DefaultTimeZone);
        var input = Log(LogType.WaterQuality);
        input.ObservedAt = FarmClock.StartOfDayUtc(Today.AddDays(-8), zone).AddHours(12);
        input.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 3.9m } };
        var saved = await Resolve<LogAppService>().Create(input);

        var dashboard = await Resolve<Dashboard.DashboardAppService>().Get();

        dashboard.WaterQualityAlerts.ShouldContain(a => a.LogIds.Contains(saved.Log.Id));
    }

    [Fact]
    public async Task Water_quality_corrections_void_the_original_and_voiding_a_follow_up_reopens_the_alert()
    {
        var logs = Resolve<LogAppService>();
        var observedAt = DateTime.UtcNow.AddMinutes(-30);
        var input = Log(LogType.WaterQuality);
        input.ObservedAt = observedAt;
        input.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 3.9m } };
        var original = await logs.Create(input);

        var followUp = Log(LogType.WaterQuality);
        followUp.ObservedAt = observedAt.AddMinutes(10);
        followUp.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 5.2m } };
        var inRange = await logs.Create(followUp);
        (await logs.Get(original.Log.Id)).Measurements.Single().AlertStatus.ShouldBe("Resolved");

        var edit = Log(LogType.WaterQuality);
        edit.Id = original.Log.Id;
        edit.RowVersion = original.Log.RowVersion;
        await Should.ThrowAsync<UserFriendlyException>(() => logs.Update(edit));

        LoginAsPilotOwner();
        await logs.Void(new VoidInput { Id = inRange.Log.Id, Reason = "The follow-up reading was entered against the wrong probe." });
        (await logs.Get(original.Log.Id)).Measurements.Single().AlertStatus.ShouldBe("Open");

        await logs.Void(new VoidInput { Id = original.Log.Id, Reason = "Wrong probe; recording the corrected value." });
        var replacement = Log(LogType.WaterQuality);
        replacement.ObservedAt = observedAt;
        replacement.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.DO, Value = 5.2m } };
        var corrected = await logs.Create(replacement);
        corrected.Log.Id.ShouldNotBe(original.Log.Id);

        var history = (await logs.GetList(new GetLogsInput { BatchId = original.Log.BatchId, IncludeVoided = true })).Items;
        var voidedOriginal = history.Single(l => l.Id == original.Log.Id);
        voidedOriginal.IsVoided.ShouldBeTrue();
        voidedOriginal.VoidReason.ShouldBe("Wrong probe; recording the corrected value.");
        voidedOriginal.Measurements.Single().Value.ShouldBe(3.9m);
        Q(c => c.WaterQualityMeasurements.IgnoreQueryFilters().Any(m => m.LogId == original.Log.Id && m.Value == 3.9m)).ShouldBeTrue();
    }

    [Fact]
    public async Task Invalid_reading_commits_nothing()
    {
        var input = Log(LogType.WaterQuality);
        input.Readings = new List<ReadingInput> { new() { ParameterCode = ParameterCodes.PH, Value = 15m } };
        await Should.ThrowAsync<UserFriendlyException>(() => Resolve<LogAppService>().Create(input));
        Q(c => c.ProductionLogs.IgnoreQueryFilters().Count(l => l.ClientRequestId == input.ClientRequestId)).ShouldBe(0);
    }

    // ---------------------------------------------------------------- growth sampling
    [Fact]
    public async Task Growth_sampling_computes_abw_rejects_impossible_and_warns_on_a_drop()
    {
        var logs = Resolve<LogAppService>();
        var good = Log(LogType.GrowthSampling);
        good.Growth = new GrowthInput { SampleCount = 50, TotalSampleWeightG = 400m };
        var result = await logs.Create(good);
        result.Log.AbwG.ShouldBe(8m);
        result.Indicators.LatestSampleAbwG.ShouldBe(8m);
        (await logs.GetList(new GetLogsInput { BatchId = BatchId(CurrentBatch), LogType = LogType.GrowthSampling })).Items.First(l => l.Id == result.Log.Id).GrowthRateGPerDay.ShouldNotBeNull();

        var impossible = Log(LogType.GrowthSampling);
        impossible.Growth = new GrowthInput { SampleCount = 1, TotalSampleWeightG = 61m };
        await Should.ThrowAsync<UserFriendlyException>(() => logs.Create(impossible));

        var drop = Log(LogType.GrowthSampling);
        drop.ObservedAt = DateTime.UtcNow.AddMinutes(-1);
        drop.Growth = new GrowthInput { SampleCount = 50, TotalSampleWeightG = 300m }; // 6 g after 8 g
        (await logs.Create(drop)).Warnings.ShouldContain(w => w.Kind == "Growth");
    }

    [Fact]
    public async Task A_possible_mistake_stays_flagged_until_corrected_confirmed_or_voided()
    {
        // DEC-188: the ABW drop warning becomes a flag on the entry.
        var logs = Resolve<LogAppService>();
        var flags = Resolve<Capstone.EntryChecks.EntryFlagAppService>();
        var good = Log(LogType.GrowthSampling);
        good.ObservedAt = DateTime.UtcNow.AddMinutes(-10);
        good.Growth = new GrowthInput { SampleCount = 50, TotalSampleWeightG = 400m };
        await logs.Create(good);

        var drop = Log(LogType.GrowthSampling);
        drop.ObservedAt = DateTime.UtcNow.AddMinutes(-5);
        drop.Growth = new GrowthInput { SampleCount = 50, TotalSampleWeightG = 300m };
        var saved = await logs.Create(drop);
        var open = (await flags.GetOpen()).Where(f => f.RecordId == saved.Log.Id).ToList();
        open.Count.ShouldBe(1);
        open[0].Kind.ShouldBe("Growth");
        open[0].Record.ShouldBe(EntryFlagRecord.Log);
        open[0].CanConfirm.ShouldBeTrue();

        // It's right needs a reason.
        await Should.ThrowAsync<UserFriendlyException>(() => flags.Confirm(new Capstone.EntryChecks.ConfirmEntryFlagInput { Id = open[0].Id, Reason = " " }));

        // Correcting the sample and saving again clears it.
        drop.Id = saved.Log.Id;
        drop.RowVersion = saved.Log.RowVersion;
        drop.Growth = new GrowthInput { SampleCount = 50, TotalSampleWeightG = 410m };
        await logs.Update(drop);
        (await flags.GetOpen()).ShouldNotContain(f => f.RecordId == saved.Log.Id);
        (await flags.GetForRecord(new Capstone.EntryChecks.GetEntryFlagsInput { Record = EntryFlagRecord.Log, RecordId = saved.Log.Id }))
            .Single().Status.ShouldBe(EntryFlagStatus.Corrected);

        // A second drop, confirmed with a reason, is kept as Confirmed and not raised again by the same save.
        var again = Log(LogType.GrowthSampling);
        again.ObservedAt = DateTime.UtcNow.AddMinutes(-1);
        again.Growth = new GrowthInput { SampleCount = 50, TotalSampleWeightG = 250m };
        var second = await logs.Create(again);
        var flag = (await flags.GetOpen()).Single(f => f.RecordId == second.Log.Id);
        (await flags.Confirm(new Capstone.EntryChecks.ConfirmEntryFlagInput { Id = flag.Id, Reason = "Sampled the small shrimp near the gate" })).Status.ShouldBe(EntryFlagStatus.Confirmed);
        (await flags.GetOpen()).ShouldNotContain(f => f.RecordId == second.Log.Id);
    }

    [Fact]
    public async Task Growth_sampling_takes_a_typed_abw_without_a_sample()
    {
        var logs = Resolve<LogAppService>();
        var typed = Log(LogType.GrowthSampling);
        typed.Growth = new GrowthInput { AbwG = 7.4m };
        var result = await logs.Create(typed);
        result.Log.AbwG.ShouldBe(7.4m);
        result.Log.Growth.SampleCount.ShouldBeNull();

        var half = Log(LogType.GrowthSampling);
        half.Growth = new GrowthInput { AbwG = 7.4m, SampleCount = 50 };
        await Should.ThrowAsync<UserFriendlyException>(() => logs.Create(half));

        var none = Log(LogType.GrowthSampling);
        none.Growth = new GrowthInput();
        await Should.ThrowAsync<UserFriendlyException>(() => logs.Create(none));
    }

    // ---------------------------------------------------------------- mortality
    [Fact]
    public async Task Mortality_causes_need_their_detail_and_large_counts_warn()
    {
        var logs = Resolve<LogAppService>();
        var before = (await Resolve<BatchAppService>().Get(BatchId(CurrentBatch))).Indicators.EstimatedPopulation;

        var noName = Log(LogType.Mortality);
        noName.Mortality = new MortalityInput { Count = 10, Cause = MortalityCause.Disease };
        await Should.ThrowAsync<UserFriendlyException>(() => logs.Create(noName));
        var noOther = Log(LogType.Mortality);
        noOther.Mortality = new MortalityInput { Count = 10, Cause = MortalityCause.Others };
        await Should.ThrowAsync<UserFriendlyException>(() => logs.Create(noOther));

        var disease = Log(LogType.Mortality);
        disease.Mortality = new MortalityInput { Count = 3000, Cause = MortalityCause.Disease, DiseaseName = "AHPND", OtherCause = "ignored", Symptoms = "pale hepatopancreas" };
        var result = await logs.Create(disease);
        result.Indicators.EstimatedPopulation.ShouldBe(before - 3000);
        result.Log.Mortality.OtherCause.ShouldBeNull();
        result.Warnings.ShouldContain(w => w.Kind == "Mortality"); // over 1% of the estimated population
        result.Log.IsHighMortality.ShouldBeTrue();
        Q(c => c.FarmNotifications.IgnoreQueryFilters().Any(n => n.Type == FarmNotificationType.HighMortality)).ShouldBeFalse(); // DEC-49
        var dashboard = await Resolve<Dashboard.DashboardAppService>().Get();
        dashboard.HighMortality.ShouldContain(h => h.LogId == result.Log.Id);

        var waterQuality = Log(LogType.Mortality);
        waterQuality.Mortality = new MortalityInput { Count = 10, Cause = MortalityCause.WaterQuality };
        (await logs.Create(waterQuality)).Warnings.ShouldBeEmpty();
    }

    // ---------------------------------------------------------------- pond application
    [Fact]
    public async Task Chemical_application_deducts_stock_and_rejects_feed()
    {
        var logs = Resolve<LogAppService>();
        var lime = LotId(LimeLot);
        var before = LotQty(lime);
        var input = Log(LogType.ChemicalApplication);
        input.ChemicalApplication = new ChemicalApplicationInput { Reason = "Low alkalinity", Usages = new() { new() { LotId = lime, Quantity = 20 } } };
        var saved = await logs.Create(input);
        LotQty(lime).ShouldBe(before - 20m);
        saved.Log.ChemicalApplication.Usages.Single().Quantity.ShouldBe(20m);

        var feed = Log(LogType.ChemicalApplication);
        feed.ChemicalApplication = new ChemicalApplicationInput { Usages = new() { new() { LotId = LotId(FeedLot), Quantity = 5 } } };
        await Should.ThrowAsync<UserFriendlyException>(() => logs.Create(feed));
        var zero = Log(LogType.ChemicalApplication);
        zero.ChemicalApplication = new ChemicalApplicationInput { Usages = new() { new() { LotId = lime, Quantity = 0 } } };
        await Should.ThrowAsync<UserFriendlyException>(() => logs.Create(zero));
    }

    [Fact]
    public async Task Retired_log_types_cannot_be_created()
    {
        var logs = Resolve<LogAppService>();
        foreach (var type in new[] { LogType.PondPreparation, LogType.Feeding, LogType.PostProduction })
        {
            var input = Log(type);
            input.Notes = "x";
            await Should.ThrowAsync<UserFriendlyException>(() => logs.Create(input));
        }
    }

    [Fact]
    public async Task Technician_edits_own_entries_only_and_edits_reverse_stock()
    {
        var logs = Resolve<LogAppService>();
        var lime = LotId(LimeLot);
        SaveLogInput Chemical(decimal qty) => new()
        {
            BatchId = BatchId(CurrentBatch), LogType = LogType.ChemicalApplication, ObservedAt = DateTime.UtcNow.AddMinutes(-10), ClientRequestId = Guid.NewGuid(),
            ChemicalApplication = new ChemicalApplicationInput { Reason = "Liming", Usages = new() { new() { LotId = lime, Quantity = qty } } },
        };
        var ownerLog = await logs.Create(Chemical(5m));

        LoginAsPilotTechnician();
        var edit = Chemical(6m);
        edit.Id = ownerLog.Log.Id;
        await Should.ThrowAsync<AbpAuthorizationException>(() => logs.Update(edit));

        var mine = await logs.Create(Chemical(10m));
        var before = LotQty(lime);
        var mineEdit = Chemical(12m);
        mineEdit.Id = mine.Log.Id;
        var updated = await logs.Update(mineEdit);
        updated.Log.ChemicalApplication.Usages.Single().Quantity.ShouldBe(12m);
        LotQty(lime).ShouldBe(before - 2m);
        Q(c => c.StockMovements.IgnoreQueryFilters().Count(m => m.SourceLogId == mine.Log.Id)).ShouldBe(3); // usage, reversal, new usage
    }

    [Fact]
    public async Task Owner_voids_a_log_with_a_reason_and_its_stock_returns()
    {
        var logs = Resolve<LogAppService>();
        var lime = LotId(LimeLot);
        var before = LotQty(lime);
        var input = Log(LogType.ChemicalApplication);
        input.ChemicalApplication = new ChemicalApplicationInput { Usages = new() { new() { LotId = lime, Quantity = 15 } } };
        var saved = await logs.Create(input);

        LoginAsPilotTechnician();
        await Should.ThrowAsync<AbpAuthorizationException>(() => logs.Void(new VoidInput { Id = saved.Log.Id, Reason = "x" }));
        LoginAsPilotOwner();
        await logs.Void(new VoidInput { Id = saved.Log.Id, Reason = "Duplicate entry" });
        LotQty(lime).ShouldBe(before);
        (await logs.GetList(new GetLogsInput { BatchId = BatchId(CurrentBatch) })).Items.ShouldNotContain(l => l.Id == saved.Log.Id);
        Q(c => c.ProductionLogs.IgnoreQueryFilters().Single(l => l.Id == saved.Log.Id).VoidReason).ShouldBe("Duplicate entry");

        // With "include voided" the entry comes back marked, with its reason and who voided it, and offers no actions.
        var withVoided = (await logs.GetList(new GetLogsInput { BatchId = BatchId(CurrentBatch), IncludeVoided = true })).Items.Single(l => l.Id == saved.Log.Id);
        withVoided.IsVoided.ShouldBeTrue();
        withVoided.VoidReason.ShouldBe("Duplicate entry");
        withVoided.VoidedBy.ShouldNotBeNullOrWhiteSpace();
        withVoided.CanEdit.ShouldBeFalse();
        withVoided.CanVoid.ShouldBeFalse();
        (await logs.GetTypeCounts(new GetLogsInput { BatchId = BatchId(CurrentBatch), IncludeVoided = true })).ShouldContain(x => x.Status == (int)LogType.ChemicalApplication && x.Count > 0);
        (await logs.GetTypeCounts(new GetLogsInput { BatchId = BatchId(CurrentBatch) })).Where(x => x.Status == (int)LogType.ChemicalApplication).Sum(x => x.Count)
            .ShouldBeLessThan((await logs.GetTypeCounts(new GetLogsInput { BatchId = BatchId(CurrentBatch), IncludeVoided = true })).Where(x => x.Status == (int)LogType.ChemicalApplication).Sum(x => x.Count));

        // The lot's ledger names the source of the usage and of its reversal.
        var ledger = await Resolve<Inventory.InventoryAppService>().GetMovements(lime);
        ledger.Where(m => m.SourceLogId == saved.Log.Id).ShouldAllBe(m => m.Source == "Pond application");
    }

    [Fact]
    public async Task Feeding_sheet_shows_the_farm_schedule_and_accepts_feedings_1_to_8()
    {
        var feeding = Resolve<FeedingAppService>();
        await feeding.Save(Session(5m, 4));
        var sheet = await feeding.GetSheet(new GetFeedingSheetInput { CycleId = CycleId("C-2026-01"), FeedDate = Today });
        sheet.FeedingTimes.ShouldBe(new[] { "06:00", "10:00", "14:00", "18:00" });
        var row = sheet.Rows.Single(r => r.BatchCode == CurrentBatch);
        row.Sessions.Count.ShouldBe(4);
        row.Sessions[3].Kg.ShouldBe(5m);

        // DEC-206: a feeding beyond the schedule is an extra; it needs the time it was fed, then adds a slot; 0 and 9 are rejected.
        await Should.ThrowAsync<UserFriendlyException>(() => feeding.Save(Session(2m, 6)));
        var extra = Session(2m, 6);
        extra.FedAtTime = "16:30";
        await feeding.Save(extra);
        (await feeding.GetSheet(new GetFeedingSheetInput { CycleId = CycleId("C-2026-01"), FeedDate = Today })).Rows.Single(r => r.BatchCode == CurrentBatch).Sessions.Count.ShouldBe(6);
        // Feeding 5, between the plan and the extra, was never due: it is not counted as missing.
        var day = (await Resolve<BatchAppService>().GetLogCalendar(BatchId(CurrentBatch))).Days.Single(d => d.Date == Today);
        day.Feedings.Count.ShouldBe(6);
        day.Feedings[4].ShouldBe(DailyCellStatus.NotRequired);
        day.Feedings[5].ShouldBe(DailyCellStatus.Logged);
        await Should.ThrowAsync<UserFriendlyException>(() => feeding.Save(Session(2m, 0)));
        await Should.ThrowAsync<UserFriendlyException>(() => feeding.Save(Session(2m, 9)));
    }

    [Fact]
    public async Task Feeding_movements_name_their_session_in_the_lot_ledger()
    {
        var saved = await Resolve<FeedingAppService>().Save(Session(12m, 2));
        var ledger = await Resolve<Inventory.InventoryAppService>().GetMovements(LotId(FeedLot));
        ledger.Single(m => m.FeedingSessionId == saved.Session.Id).Source.ShouldBe($"Feeding 2, {Today:MMM d, yyyy}");
    }
}
