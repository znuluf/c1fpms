using Capstone.Domain;
using Capstone.Harvests;
using Abp.Authorization;
using Abp.UI;
using Capstone.Logbooks;
using Capstone.Logbooks.Dto;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.Production.Dto;
using Capstone.ReferenceData;
using Capstone.Resources;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>Step C: fry deliveries, pond preparation, Create Batch (Stocking), failure and closure (AC-06 to AC-10, AC-15 to AC-17).</summary>
public class Lifecycle_Tests : FpmsTestBase
{
    private static DateOnly FarmToday() => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));

    private static ModelStateDictionary ValidateApiModel(object model)
    {
        var services = new ServiceCollection().AddMvcCore().AddDataAnnotations().Services;
        using var provider = services.BuildServiceProvider();
        var validator = provider.GetRequiredService<IObjectModelValidator>();
        var actionContext = new ActionContext(new DefaultHttpContext(), new RouteData(), new ActionDescriptor(), new ModelStateDictionary());
        validator.Validate(actionContext, null, string.Empty, model);
        return actionContext.ModelState;
    }

    private static List<ReadingInput> Baseline() => new()
    {
        new() { ParameterCode = ParameterCodes.Temperature, Value = 29m },
        new() { ParameterCode = ParameterCodes.Salinity, Value = 20m },
        new() { ParameterCode = ParameterCodes.PH, Value = 7.8m },
        new() { ParameterCode = ParameterCodes.DO, Value = 6m },
    };

    private BatchStockingInput Stocking(string pondCode, long pl, DateTime? at = null) => new()
    {
        PondId = PondId(pondCode), PlCount = pl, StockedAt = at ?? DateTime.UtcNow.AddMinutes(-1),
        AcclimationMinutes = 45, InitialSurvivalEstimatePct = 95, Readings = Baseline(),
    };

    private async Task<Guid> NewPreparedPondAsync(int number)
    {
        var ponds = Resolve<PondAppService>();
        var id = await ponds.Create(new PondEditDto { PrefixId = PrefixId("GP"), Number = number, AreaM2 = 1000, MaxDepthM = 1.5m });
        await ponds.AddPreparationEntry(new AddPreparationEntryInput { PondId = id, ObservedAt = DateTime.UtcNow.AddDays(-3), Description = "Drained and limed" });
        await ponds.MarkPrepared(new Capstone.Ponds.MarkPreparedInput { Id = id });
        return id;
    }

    // ---------------------------------------------------------------- AC-06 fry deliveries
    [Fact]
    public async Task AC06_delivery_status_history_keeps_every_change_with_who_made_it()
    {
        var service = Resolve<FryDeliveryAppService>();
        var saved = await service.Create(new FryDeliveryEditDto
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = "HL-NEW", DeliveryDate = FarmToday().AddDays(7), PlAgeDays = 25, PlOrdered = 100000,
        });
        saved.Warnings.ShouldContain(w => w.Kind == "PlAge");
        (await service.Get(saved.Id)).PlReceived.ShouldBeNull(); // DEC-131: an order has no count

        LoginAsPilotTechnician();
        // Arrival goes through Receive, which takes the count (an order goes straight to Received, DEC-180).
        await Should.ThrowAsync<UserFriendlyException>(() => service.UpdateStatus(new UpdateFryDeliveryStatusInput { DeliveryId = saved.Id, Status = FryDeliveryStatus.Received }));
        await service.Receive(new ReceiveFryInput { DeliveryId = saved.Id, PlReceived = 103000, SfscNo = "SFSC-1" });
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = saved.Id, PlReceived = 1 }));
        await Should.ThrowAsync<AbpAuthorizationException>(() => service.Update(new FryDeliveryEditDto { Id = saved.Id, FryReceiptNo = "X", PlReceived = 1 }));

        var detail = await service.Get(saved.Id);
        detail.Status.ShouldBe(FryDeliveryStatus.Received);
        detail.PlReceived.ShouldBe(103000);
        detail.SfscNo.ShouldBe("SFSC-1");
        detail.ReceivedAtUtc.ShouldNotBeNull();
        detail.History.Count.ShouldBe(2);
        detail.History.Select(h => h.ChangedBy).ShouldContain("Tomas Technician");
    }

    // ---------------------------------------------------------------- DEC-131 delivery steps
    [Fact]
    public async Task Fry_logged_at_the_gate_need_their_count_and_take_the_arrival_day_as_delivery_date()
    {
        var service = Resolve<FryDeliveryAppService>();
        var input = new FryDeliveryEditDto
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), DeliveryDate = new DateOnly(2030, 1, 1), PlAgeDays = 12,
            InitialStatus = FryDeliveryStatus.Received, ReceivedAt = DateTime.UtcNow.AddHours(-2),
        };
        await Should.ThrowAsync<UserFriendlyException>(() => service.Create(input)); // no count
        input.PlReceived = 120000;
        await Should.ThrowAsync<UserFriendlyException>(() => service.Create(input)); // no receipt number
        input.FryReceiptNo = "HL-GATE";
        var id = (await service.Create(input)).Id;
        var d = await service.Get(id);
        d.Status.ShouldBe(FryDeliveryStatus.Received);
        d.DeliveryDate.ShouldBe(FarmClock.LocalDate(DateTime.UtcNow.AddHours(-2), FarmClock.Resolve(FarmClock.DefaultTimeZone)));
        d.History.Single().Note.ShouldBe("Recorded at arrival");

        // An order needs the PL ordered count and keeps no count even if one is sent.
        var order = new FryDeliveryEditDto { HatcheryId = input.HatcheryId, DeliveryDate = FarmToday().AddDays(5), PlReceived = 5 };
        await Should.ThrowAsync<UserFriendlyException>(() => service.Create(order));
        order.PlOrdered = 200000;
        ValidateApiModel(order).IsValid.ShouldBeTrue();
        var orderId = (await service.Create(order)).Id;
        var savedOrder = await service.Get(orderId);
        savedOrder.PlReceived.ShouldBeNull();
        savedOrder.FryReceiptNo.ShouldBeNull();

        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = orderId, PlReceived = 198000 }));
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = orderId, FryReceiptNo = "HL-GATE", PlReceived = 198000 }));
        await service.Receive(new ReceiveFryInput { DeliveryId = orderId, FryReceiptNo = "HL-ORDER", PlReceived = 198000 });
        (await service.Get(orderId)).FryReceiptNo.ShouldBe("HL-ORDER");
    }

    [Fact]
    public async Task Delivery_steps_follow_the_flow_and_endings_need_a_reason()
    {
        var service = Resolve<FryDeliveryAppService>();
        FryDeliveryEditDto Order(string number) => new()
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = number, DeliveryDate = FarmToday(), PlOrdered = 100000,
        };
        var a = (await service.Create(Order("HL-A"))).Id;
        // An order that never comes is cancelled, and the cancel needs a reason; then it takes no further steps.
        await Should.ThrowAsync<UserFriendlyException>(() => service.UpdateStatus(new UpdateFryDeliveryStatusInput { DeliveryId = a, Status = FryDeliveryStatus.Cancelled }));
        await service.UpdateStatus(new UpdateFryDeliveryStatusInput { DeliveryId = a, Status = FryDeliveryStatus.Cancelled, Note = "Hatchery had no stock" });
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = a, PlReceived = 1000 }));

        // Fry refused at the gate after being counted in.
        var b = (await service.Create(Order("HL-B"))).Id;
        await service.Receive(new ReceiveFryInput { DeliveryId = b, PlReceived = 99000 });
        await service.UpdateStatus(new UpdateFryDeliveryStatusInput { DeliveryId = b, Status = FryDeliveryStatus.Rejected, Note = "Failed the stress test" });
        (await service.Get(b)).Status.ShouldBe(FryDeliveryStatus.Rejected);

        // DEC-180: with no In transit step, fry that arrive and fail the gate check are rejected straight from the order,
        // with a reason, and are never counted.
        var c = (await service.Create(Order("HL-C"))).Id;
        await Should.ThrowAsync<UserFriendlyException>(() => service.UpdateStatus(new UpdateFryDeliveryStatusInput { DeliveryId = c, Status = FryDeliveryStatus.Rejected }));
        await service.UpdateStatus(new UpdateFryDeliveryStatusInput { DeliveryId = c, Status = FryDeliveryStatus.Rejected, Note = "Weak fry at the gate" });
        var rejected = await service.Get(c);
        rejected.Status.ShouldBe(FryDeliveryStatus.Rejected);
        rejected.PlReceived.ShouldBeNull();
    }

    [Fact]
    public async Task Only_the_owner_takes_back_a_step_and_taking_back_received_clears_the_count()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = (await service.Create(new FryDeliveryEditDto
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = "HL-UNDO", DeliveryDate = FarmToday(), PlOrdered = 100000,
        })).Id;
        await service.Receive(new ReceiveFryInput { DeliveryId = id, PlReceived = 101000 });

        LoginAsPilotTechnician();
        await Should.ThrowAsync<AbpAuthorizationException>(() => Resolve<FryDeliveryAppService>().UndoLastStep(new UndoDeliveryStepInput { DeliveryId = id, Reason = "mistake" }));

        LoginAsPilotOwner();
        await Should.ThrowAsync<UserFriendlyException>(() => service.UndoLastStep(new UndoDeliveryStepInput { DeliveryId = id }));
        await service.UndoLastStep(new UndoDeliveryStepInput { DeliveryId = id, Reason = "Marked received by mistake" });
        var d = await service.Get(id);
        d.Status.ShouldBe(FryDeliveryStatus.Ordered);
        d.PlReceived.ShouldBeNull();
        d.History.Count.ShouldBe(1);
        // The first step cannot be undone.
        await Should.ThrowAsync<UserFriendlyException>(() => service.UndoLastStep(new UndoDeliveryStepInput { DeliveryId = id, Reason = "again" }));
    }

    [Fact]
    public async Task AC06_batch_number_is_unique_per_hatchery_and_stocked_delivery_status_is_fixed()
    {
        var service = Resolve<FryDeliveryAppService>();
        await Should.ThrowAsync<UserFriendlyException>(() => service.Create(new FryDeliveryEditDto
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = "HL-0530", DeliveryDate = FarmToday().AddDays(7), PlAgeDays = 12, PlOrdered = 1000,
        }));
        var stocked = (await service.GetAll(new GetFryDeliveriesInput())).Items.Single(d => d.FryReceiptNo == "HL-0530");
        stocked.IsStocked.ShouldBeTrue();
        stocked.PlLeft.ShouldBe(0);
        await Should.ThrowAsync<UserFriendlyException>(() => service.UpdateStatus(new UpdateFryDeliveryStatusInput { DeliveryId = stocked.Id, Status = FryDeliveryStatus.Rejected }));
    }

    [Fact]
    public async Task Fry_delivery_orders_reserve_human_selected_ponds_and_cancellation_releases_them()
    {
        var service = Resolve<FryDeliveryAppService>();
        FryDeliveryEditDto Order(string number) => new()
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = number, DeliveryDate = FarmToday().AddDays(3),
            PlOrdered = 100000, PondAllocations = new() { new() { PondId = PondId("GP-03"), PlannedPlCount = 40000 } },
        };
        var first = await service.Create(Order("HL-PLAN-A"));
        var planned = await service.Get(first.Id);
        planned.PondAllocations.Count.ShouldBe(1);
        planned.PondAllocations[0].PlannedPlCount.ShouldBe(40000);
        var reservedPond = await Resolve<PondAppService>().Get(PondId("GP-03"));
        reservedPond.IsReserved.ShouldBeTrue();
        reservedPond.Status.ShouldBe(PondDisplayStatus.Prepared); // reservation is separate from physical readiness
        await Should.ThrowAsync<UserFriendlyException>(() => service.Create(Order("HL-PLAN-B")));

        await service.UpdateStatus(new UpdateFryDeliveryStatusInput { DeliveryId = first.Id, Status = FryDeliveryStatus.Cancelled, Note = "Order cancelled" });
        var second = await service.Create(Order("HL-PLAN-C"));
        await Should.ThrowAsync<UserFriendlyException>(() => service.UndoLastStep(new UndoDeliveryStepInput { DeliveryId = first.Id, Reason = "Restore the order" }));

        await service.UpdateStatus(new UpdateFryDeliveryStatusInput { DeliveryId = second.Id, Status = FryDeliveryStatus.Cancelled, Note = "Second order cancelled" });
        await service.UndoLastStep(new UndoDeliveryStepInput { DeliveryId = first.Id, Reason = "Restore the order" });
        var restored = await service.Get(first.Id);
        restored.Status.ShouldBe(FryDeliveryStatus.Ordered);
        restored.PondAllocations.Single().ReleasedAtUtc.ShouldBeNull();
    }

    [Fact]
    public async Task Planned_pond_reservation_is_fulfilled_by_the_actual_stocking_batch()
    {
        var deliveries = Resolve<FryDeliveryAppService>();
        var order = await deliveries.Create(new FryDeliveryEditDto
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = "HL-PLAN-STOCK",
            DeliveryDate = FarmToday(), PlOrdered = 100000,
            PondAllocations = new() { new() { PondId = PondId("GP-03"), PlannedPlCount = 40000 } },
        });
        await deliveries.Receive(new ReceiveFryInput { DeliveryId = order.Id, PlReceived = 100000 });
        var stocked = await Resolve<CycleAppService>().CreateBatches(new CreateBatchesInput
        {
            FryDeliveryId = order.Id, ClientRequestId = Guid.NewGuid(), Batches = new() { Stocking("GP-03", 39000) },
        });
        var detail = await deliveries.Get(order.Id);
        detail.PondAllocations.Single().FulfilledAtUtc.ShouldNotBeNull();
        detail.PondAllocations.Single().PondBatchId.ShouldBe(stocked.Batches.Single().Id);
        detail.PondAllocations.Single().PlannedPlCount.ShouldBe(40000); // the plan is retained; actual stocking is separate
    }

    [Fact]
    public async Task A_pond_is_planned_once_its_preparation_has_started()
    {
        var ponds = Resolve<PondAppService>();
        var id = await ponds.Create(new PondEditDto { PrefixId = PrefixId("GP"), Number = 8, AreaM2 = 1000, MaxDepthM = 1.5m });
        var deliveries = Resolve<FryDeliveryAppService>();
        FryDeliveryEditDto Order(string number) => new()
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = number, DeliveryDate = FarmToday().AddDays(10),
            PlOrdered = 100000, PondAllocations = new() { new() { PondId = id, PlannedPlCount = 50000 } },
        };

        // DEC-261: an empty pond nobody has started preparing cannot be planned, and is not offered.
        await Should.ThrowAsync<UserFriendlyException>(() => deliveries.Create(Order("HL-PREP-A")));
        (await deliveries.GetPondAllocationOptions()).ShouldNotContain(o => o.Id == id);

        await ponds.AddPreparationEntry(new AddPreparationEntryInput { PondId = id, ObservedAt = DateTime.UtcNow.AddDays(-1), Description = "Drained pond, drying started" });
        (await deliveries.GetPondAllocationOptions()).Single(o => o.Id == id).PreparationState.ShouldBe("Being prepared");
        var order = await deliveries.Create(Order("HL-PREP-B"));
        (await deliveries.Get(order.Id)).PondAllocations.Single().PreparationState.ShouldBe("Being prepared");
    }

    [Fact]
    public async Task The_plan_is_a_guide_it_changes_after_receipt_and_finish_stocking_releases_what_was_not_stocked()
    {
        var deliveries = Resolve<FryDeliveryAppService>();
        var order = await deliveries.Create(new FryDeliveryEditDto
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = "HL-PLAN-GUIDE", DeliveryDate = FarmToday(), PlOrdered = 100000,
            PondAllocations = new() { new() { PondId = PondId("GP-03"), PlannedPlCount = 40000 } },
        });
        await deliveries.Receive(new ReceiveFryInput { DeliveryId = order.Id, PlReceived = 100000 });

        // DEC-261: a pond outside the plan can be stocked.
        var other = await NewPreparedPondAsync(9);
        await Resolve<CycleAppService>().CreateBatches(new CreateBatchesInput
        {
            FryDeliveryId = order.Id, ClientRequestId = Guid.NewGuid(), Batches = new() { new() { PondId = other, PlCount = 30000, StockedAt = DateTime.UtcNow.AddMinutes(-1), AcclimationMinutes = 45, InitialSurvivalEstimatePct = 95, Readings = Baseline() } },
        });

        // The plan still changes after receipt, up to the PL left to stock (70,000).
        await Should.ThrowAsync<UserFriendlyException>(() => deliveries.UpdatePondPlan(new UpdatePondPlanInput
        {
            DeliveryId = order.Id, PondAllocations = new() { new() { PondId = PondId("GP-03"), PlannedPlCount = 80000 } },
        }));
        await deliveries.UpdatePondPlan(new UpdatePondPlanInput
        {
            DeliveryId = order.Id, PondAllocations = new() { new() { PondId = PondId("GP-03"), PlannedPlCount = 60000 } },
        });
        (await deliveries.Get(order.Id)).PondAllocations.Single(a => a.ReleasedAtUtc == null).PlannedPlCount.ShouldBe(60000);

        // Finish stocking releases GP-03, which was planned but not stocked, so other deliveries can use it.
        var detail = await deliveries.Get(order.Id);
        await deliveries.FinishStocking(new FinishStockingInput
        {
            DeliveryId = order.Id, RowVersion = detail.RowVersion,
            Shortfalls = new() { new() { Reason = ShortfallReason.LeftOver, Count = 70000, Note = "Kept for the nursery" } },
        });
        (await deliveries.Get(order.Id)).PondAllocations.ShouldAllBe(a => a.ReleasedAtUtc != null);
        (await Resolve<PondAppService>().Get(PondId("GP-03"))).IsReserved.ShouldBeFalse();
        await Should.ThrowAsync<UserFriendlyException>(() => deliveries.UpdatePondPlan(new UpdatePondPlanInput { DeliveryId = order.Id }));
    }

    // ---------------------------------------------------------------- AC-07 pond preparation
    [Fact]
    public async Task AC07_first_entry_opens_preparation_and_mark_prepared_needs_an_entry()
    {
        var ponds = Resolve<PondAppService>();
        var id = await ponds.Create(new PondEditDto { PrefixId = PrefixId("GP"), Number = 7, AreaM2 = 1000, MaxDepthM = 1.5m });
        (await ponds.Get(id)).Status.ShouldBe(PondDisplayStatus.Available);
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.MarkPrepared(new Capstone.Ponds.MarkPreparedInput { Id = id }));

        LoginAsPilotTechnician();
        await ponds.AddPreparationEntry(new AddPreparationEntryInput { PondId = id, ObservedAt = DateTime.UtcNow.AddDays(-2), Description = "Drained pond, drying started" });
        (await ponds.Get(id)).Status.ShouldBe(PondDisplayStatus.UnderPreparation);
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.AddPreparationEntry(new AddPreparationEntryInput { PondId = id, ObservedAt = DateTime.UtcNow.AddDays(1), Description = "future" }));

        // DEC-262: the prepared time may be in the past, but not before the last entry and not in the future.
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.MarkPrepared(new Capstone.Ponds.MarkPreparedInput { Id = id, PreparedAt = DateTime.UtcNow.AddDays(-3) }));
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.MarkPrepared(new Capstone.Ponds.MarkPreparedInput { Id = id, PreparedAt = DateTime.UtcNow.AddHours(2) }));
        var preparedAt = DateTime.SpecifyKind(DateTime.UtcNow.AddDays(-1).Date.AddHours(8), DateTimeKind.Utc);
        await ponds.MarkPrepared(new Capstone.Ponds.MarkPreparedInput { Id = id, PreparedAt = preparedAt });
        var detail = await ponds.Get(id);
        detail.Status.ShouldBe(PondDisplayStatus.Prepared);
        detail.OpenRound.PreparedAtUtc.ShouldBe(preparedAt);
        detail.OpenRound.Entries.Count.ShouldBe(1);
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.AddPreparationEntry(new AddPreparationEntryInput { PondId = id, ObservedAt = DateTime.UtcNow, Description = "more" }));

        LoginAsPilotOwner();
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.SetManualStatus(new SetPondStatusInput { Id = id, ManualStatus = PondManualStatus.UnderMaintenance }));
    }

    [Fact]
    public async Task AC07_a_stocked_pond_cannot_be_prepared_but_a_harvested_one_can()
    {
        var ponds = Resolve<PondAppService>();
        await Should.ThrowAsync<UserFriendlyException>(() => ponds.AddPreparationEntry(new AddPreparationEntryInput { PondId = PondId("GP-02"), ObservedAt = DateTime.UtcNow, Description = "x" }));
        (await ponds.Get(PondId("GP-01"))).Status.ShouldBe(PondDisplayStatus.PostHarvest);
        await ponds.AddPreparationEntry(new AddPreparationEntryInput { PondId = PondId("GP-01"), ObservedAt = DateTime.UtcNow.AddHours(-1), Description = "Sludge removed" });
        (await ponds.Get(PondId("GP-01"))).Status.ShouldBe(PondDisplayStatus.UnderPreparation);
    }

    // ---------------------------------------------------------------- AC-08 stepper options
    [Fact]
    public async Task AC08_stepper_offers_only_received_unused_deliveries_and_prepared_ponds()
    {
        var options = await Resolve<CycleAppService>().GetStockingOptions(new GetStockingOptionsInput());
        options.Deliveries.Select(d => d.FryReceiptNo).ShouldBe(new[] { NewDelivery });
        options.Ponds.Select(p => p.PondCode).ShouldBe(new[] { "GP-03" });
        options.BlockedPonds.ShouldBeEmpty();
    }

    // ---------------------------------------------------------------- AC-09 Create Batch
    [Fact]
    public async Task AC09_create_batch_starts_an_active_cycle_with_generated_codes_in_one_step()
    {
        var other = await NewPreparedPondAsync(8);
        LoginAsPilotTechnician();
        var result = await Resolve<CycleAppService>().CreateBatches(new CreateBatchesInput
        {
            FryDeliveryId = DeliveryId(NewDelivery), ClientRequestId = Guid.NewGuid(),
            Batches = new() { Stocking("GP-03", 90000), Stocking("GP-08", 40000) },
        });
        var month = Domain.FarmClock.Today(Domain.FarmClock.Resolve(Domain.FarmClock.DefaultTimeZone)).ToString("yyyy-MM");
        result.CycleCreated.ShouldBeTrue();
        result.CycleCode.ShouldBe($"{month}-SBH-01");
        result.Batches.Select(b => b.BatchCode).ShouldBe(new[] { $"{month}-SBH-01-A", $"{month}-SBH-01-B" });
        result.Batches[0].StockingDensityPerM2.ShouldBe(60m); // 90,000 ÷ 1,500 m²
        result.PlLeft.ShouldBe(20000);
        // DEC-65 bands: GP-03 is intensive in an HDPE-lined pond (100–140), GP-08 semi-intensive earthen (40–60).
        result.Warnings.ShouldContain(w => w.Kind == "Density" && w.Message.StartsWith("GP-03") && w.Message.Contains("below"));
        result.Warnings.ShouldNotContain(w => w.Message.StartsWith("GP-08")); // 40 PL/m² is inside semi-intensive
        result.Batches[0].DensityFlag.ShouldBe(DensityFlag.Below);
        result.Batches[1].DensityFlag.ShouldBe(DensityFlag.Within);

        LoginAsPilotOwner();
        var cycle = await Resolve<CycleAppService>().Get(result.CycleId);
        cycle.Status.ShouldBe(CycleStatus.Active);
        cycle.BatchCount.ShouldBe(2);
        (await Resolve<PondAppService>().Get(PondId("GP-03"))).Status.ShouldBe(PondDisplayStatus.InProduction);
        (await Resolve<PondAppService>().Get(other)).OpenRound.ShouldBeNull();
        var batch = await Resolve<BatchAppService>().Get(result.Batches[0].Id);
        batch.Status.ShouldBe(BatchStatus.Stocked);
        batch.FarmingSystemAtStocking.ShouldBe(FarmingSystem.Intensive); // snapshot of the pond's override (DEC-52)
        batch.ConstructionTypeAtStocking.ShouldNotBeNull();
        batch.DensityFlag.ShouldBe(DensityFlag.Below);
        batch.HatcheryCertificationStatusAtStocking.ShouldContain("HC-2026-014");
        batch.LogCounts.ShouldContainKey(nameof(LogType.PreStockingWaterQuality));
        (await Resolve<FryDeliveryAppService>().Get(DeliveryId(NewDelivery))).IsStocked.ShouldBeTrue();
    }

    [Fact]
    public async Task AC09_allocations_cannot_exceed_the_pl_received_and_nothing_is_saved()
    {
        var cycles = Resolve<CycleAppService>();
        var before = Q(c => c.PondBatches.IgnoreQueryFilters().Count());
        await Should.ThrowAsync<UserFriendlyException>(() => cycles.CreateBatches(new CreateBatchesInput
        {
            FryDeliveryId = DeliveryId(NewDelivery), Batches = new() { Stocking("GP-03", 150001) },
        }));
        Q(c => c.PondBatches.IgnoreQueryFilters().Count()).ShouldBe(before);
        Q(c => c.ProductionCycles.IgnoreQueryFilters().Count(x => x.TenantId == GetTenantId(PilotFarm))).ShouldBe(1);
    }

    [Fact]
    public async Task AC09_stepper_rules_reject_missing_readings_unprepared_ponds_and_bad_times()
    {
        var cycles = Resolve<CycleAppService>();
        var noReadings = Stocking("GP-03", 1000);
        noReadings.Readings = new() { new() { ParameterCode = ParameterCodes.PH, Value = 7.8m } };
        await ThrowsAny(() => cycles.CreateBatches(new CreateBatchesInput { FryDeliveryId = DeliveryId(NewDelivery), Batches = new() { noReadings } }));
        await Should.ThrowAsync<UserFriendlyException>(() => cycles.CreateBatches(new CreateBatchesInput { FryDeliveryId = DeliveryId(NewDelivery), Batches = new() { Stocking("GP-01", 1000) } }));
        await Should.ThrowAsync<UserFriendlyException>(() => cycles.CreateBatches(new CreateBatchesInput { FryDeliveryId = DeliveryId(NewDelivery), Batches = new() { Stocking("GP-03", 1000, DateTime.UtcNow.AddDays(1)) } }));
        await Should.ThrowAsync<UserFriendlyException>(() => cycles.CreateBatches(new CreateBatchesInput { FryDeliveryId = DeliveryId(NewDelivery), Batches = new() { Stocking("GP-03", 1000, new DateTime(2026, 10, 1, 0, 0, 0, DateTimeKind.Utc)) } }));
        await Should.ThrowAsync<UserFriendlyException>(() => cycles.CreateBatches(new CreateBatchesInput { FryDeliveryId = DeliveryId("HL-0530"), Batches = new() { Stocking("GP-03", 1000) } }));
    }

    [Fact]
    public async Task AC09_a_retried_submit_does_not_create_twice()
    {
        var cycles = Resolve<CycleAppService>();
        var input = new CreateBatchesInput { FryDeliveryId = DeliveryId(NewDelivery), ClientRequestId = Guid.NewGuid(), Batches = new() { Stocking("GP-03", 50000) } };
        var first = await cycles.CreateBatches(input);
        var again = await cycles.CreateBatches(input);
        again.WasDuplicate.ShouldBeTrue();
        again.CycleId.ShouldBe(first.CycleId);
        Q(c => c.PondBatches.IgnoreQueryFilters().Count(b => b.CycleId == first.CycleId)).ShouldBe(1);
    }

    // ---------------------------------------------------------------- AC-10 add batches later
    [Fact]
    public async Task AC10_more_batches_can_be_added_while_pl_is_left_even_the_same_day()
    {
        var cycles = Resolve<CycleAppService>();
        var first = await cycles.CreateBatches(new CreateBatchesInput { FryDeliveryId = DeliveryId(NewDelivery), Batches = new() { Stocking("GP-03", 100000) } });
        await NewPreparedPondAsync(9);
        var options = await cycles.GetStockingOptions(new GetStockingOptionsInput { CycleId = first.CycleId });
        options.Deliveries.Single().PlLeft.ShouldBe(50000);
        options.Ponds.Select(p => p.PondCode).ShouldBe(new[] { "GP-09" });

        var second = await cycles.CreateBatches(new CreateBatchesInput { CycleId = first.CycleId, Batches = new() { Stocking("GP-09", 50000) } });
        second.CycleCreated.ShouldBeFalse();
        second.Batches.Single().BatchCode.ShouldEndWith("-B");
        second.PlLeft.ShouldBe(0);
        (await cycles.Get(first.CycleId)).CanCreateBatch.ShouldBeFalse();
    }

    // ---------------------------------------------------------------- AC-16, AC-17
    [Fact]
    public async Task AC16_closing_a_batch_fixes_final_indicators_and_locks_records()
    {
        var batches = Resolve<BatchAppService>();
        await Should.ThrowAsync<UserFriendlyException>(() => batches.Close(new CloseBatchInput { Id = BatchId(CurrentBatch), ConfirmReadOnly = true }));

        var batchId = BatchId(ReferenceBatch);
        var closed = await batches.Close(new CloseBatchInput { Id = batchId, ConfirmReadOnly = true });
        closed.FinalFcr.ShouldBe(1.2m);
        var batch = Q(c => c.PondBatches.IgnoreQueryFilters().Single(b => b.Id == batchId));
        batch.Status.ShouldBe(BatchStatus.Closed);
        batch.SurvivalRatePct.ShouldBe(71.43m);
        batch.TotalHarvestKg.ShouldBe(2500m);
        batch.CultureDays.ShouldBe(99);

        var ex = await Should.ThrowAsync<UserFriendlyException>(() => Resolve<LogAppService>().Create(new SaveLogInput
        {
            BatchId = batchId, LogType = LogType.GeneralNote, ObservedAt = DateTime.UtcNow, Notes = "late note", ClientRequestId = Guid.NewGuid(),
        }));
        ex.Message.ShouldContain("read-only");
        (await Resolve<PondAppService>().Get(PondId("GP-01"))).Status.ShouldBe(PondDisplayStatus.Available);
    }

    [Fact]
    public async Task AC17_cycle_closes_only_when_every_batch_is_closed()
    {
        var cycles = Resolve<CycleAppService>();
        var batches = Resolve<BatchAppService>();
        var cycleId = CycleId("C-2026-01");
        await Should.ThrowAsync<UserFriendlyException>(() => cycles.Close(new CloseCycleInput { Id = cycleId }));

        await batches.Close(new CloseBatchInput { Id = BatchId(ReferenceBatch), ConfirmReadOnly = true });
        await Resolve<HarvestAppService>().Create(new SaveHarvestInput
        {
            BatchId = BatchId(CurrentBatch), HarvestedAt = DateTime.UtcNow.AddMinutes(-2), HarvestType = HarvestType.Emergency,
            ShrimpLeft = false, EmergencyReason = EmergencyReason.DiseaseConcern, TotalKg = 10m, AbwSampleWeightG = 1000m, AbwSamplePieces = 100,
            Disposals = new() { new() { Kg = 10m, Reason = DisposalReason.SpoiledOrLost, Note = "Crop lost" } },
        });
        (await cycles.Get(cycleId)).CanClose.ShouldBeFalse();
        await batches.Close(new CloseBatchInput { Id = BatchId(CurrentBatch), ConfirmReadOnly = true });

        (await cycles.Get(cycleId)).CanClose.ShouldBeTrue();
        await Should.ThrowAsync<UserFriendlyException>(() => cycles.Close(new CloseCycleInput { Id = cycleId })); // outcome required (DEC-64)
        (await cycles.Get(cycleId)).SuggestedOutcome.ShouldBe(CycleOutcome.Completed);
        await Should.ThrowAsync<UserFriendlyException>(() => cycles.Close(new CloseCycleInput { Id = cycleId, Outcome = CycleOutcome.Failed }));
        await cycles.Close(new CloseCycleInput { Id = cycleId, Outcome = CycleOutcome.Completed });
        var closed = await cycles.Get(cycleId);
        closed.Status.ShouldBe(CycleStatus.Closed);
        closed.CanCreateBatch.ShouldBeFalse();
        (await Resolve<Reports.ReportAppService>().GetCyclePerformance(cycleId)).IsFinal.ShouldBeTrue();
    }

    [Fact]
    public async Task Technician_cannot_declare_failure_or_close()
    {
        LoginAsPilotTechnician();
        await Should.ThrowAsync<AbpAuthorizationException>(() => Resolve<BatchAppService>().Close(new CloseBatchInput { Id = BatchId(ReferenceBatch), ConfirmReadOnly = true }));
        await Should.ThrowAsync<AbpAuthorizationException>(() => Resolve<CycleAppService>().Close(new CloseCycleInput { Id = CycleId("C-2026-01") }));
    }

    [Fact]
    public void Batch_letters_run_A_to_Z_then_AA()
    {
        CycleAppService.NextLetter(new List<string>()).ShouldBe("A");
        CycleAppService.NextLetter(new List<string> { "A", "B" }).ShouldBe("C");
        CycleAppService.NextLetter(Enumerable.Range(0, 26).Select(i => ((char)('A' + i)).ToString()).ToList()).ShouldBe("AA");
    }

    [Fact]
    public async Task Fry_cost_is_the_amount_on_the_receipt_given_when_the_fry_arrive()
    {
        // DEC-202: the total as written on the hatchery's receipt, never a price per PL times a count.
        var deliveries = Resolve<FryDeliveryAppService>();
        var order = await deliveries.Create(new FryDeliveryEditDto
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = "HL-COST", DeliveryDate = FarmToday(), PlOrdered = 100000,
        });
        await deliveries.Receive(new ReceiveFryInput { DeliveryId = order.Id, FryReceiptNo = "DR-7731", PlReceived = 104500, CostPhp = 35250m });
        var saved = await deliveries.Get(order.Id);
        saved.CostPhp.ShouldBe(35250m);
        saved.FryReceiptNo.ShouldBe("DR-7731");
    }

    [Fact]
    public async Task Stocking_links_the_hatchery_accreditation_in_force_that_day()
    {
        // DEC-209: the batch keeps the very accreditation that applied on its stocking day; a later renewal does not change it.
        var tenantId = GetTenantId(PilotFarm);
        var hatcheryId = HatcheryId(tenantId);
        UsingDbContext(tenantId, c =>
        {
            c.HatcheryCertificates.Add(new HatcheryCertificate { TenantId = tenantId, HatcheryId = hatcheryId, CertificateType = CertificateType.BfarAccreditation, CertificateNo = "HA09-OLD", ExpiryDate = FarmToday().AddDays(30) });
        });
        var pondId = await NewPreparedPondAsync(31);
        var deliveries = Resolve<FryDeliveryAppService>();
        var order = await deliveries.Create(new FryDeliveryEditDto { HatcheryId = hatcheryId, FryReceiptNo = "HL-ACC", DeliveryDate = FarmToday(), PlOrdered = 50000 });
        await deliveries.Receive(new ReceiveFryInput { DeliveryId = order.Id, PlReceived = 50000 });
        var stocked = await Resolve<CycleAppService>().CreateBatches(new CreateBatchesInput
        {
            FryDeliveryId = order.Id, ClientRequestId = Guid.NewGuid(),
            Batches = new() { new BatchStockingInput { PondId = pondId, PlCount = 40000, StockedAt = DateTime.UtcNow.AddMinutes(-1), AcclimationMinutes = 45, InitialSurvivalEstimatePct = 95, Readings = Baseline() } },
        });
        // A later renewal does not overwrite the batch's linked accreditation.
        await Resolve<HatcheryAppService>().AddCertificate(new HatcheryCertificateDto
        {
            HatcheryId = hatcheryId, CertificateType = CertificateType.BfarAccreditation, CertificateNo = "HA09-NEXT", ExpiryDate = FarmToday().AddYears(3),
        });
        var batch = await Resolve<BatchAppService>().Get(stocked.Batches.Single().Id);
        batch.HatcheryAccreditation.ShouldNotBeNull();
        batch.HatcheryAccreditation.CertificateNo.ShouldBe("HA09-OLD");
        batch.HatcheryAccreditation.ExpiredAtStocking.ShouldBeFalse();
        batch.HatcheryCertificationStatusAtStocking.ShouldContain("HA09-OLD");
        var trace = await Resolve<Capstone.Reports.TraceAppService>().GetBatchTrace(batch.Id);
        trace.FrySource.AccreditationAtStocking.CertificateNo.ShouldBe("HA09-OLD");
    }
}
