using Abp.Authorization;
using Abp.UI;
using Capstone.Domain;
using Capstone.Farms;
using Capstone.Farms.Dto;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Logbooks;
using Capstone.Logbooks.Dto;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.Production.Dto;
using Capstone.ReferenceData;
using Capstone.Resources;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>
/// Targeted tests for the locked FPMS standardization decisions (I-01, I-02, I-04, I-05, I-06, I-12, I-21, C-02, C-04, V-10, PackLabel).
/// </summary>
public class StandardizationDecisions_Tests : FpmsTestBase
{
    private static TimeZoneInfo Zone => FarmClock.Resolve(FarmClock.DefaultTimeZone);
    private static DateOnly Today => FarmClock.Today(Zone);

    [Fact]
    public async Task Super_intensive_farming_system_can_be_saved_on_settings_and_pond()
    {
        var settingsService = Resolve<FarmSettingsAppService>();
        var settings = await settingsService.Get();
        settings.FarmingSystem = FarmingSystem.SuperIntensive;
        await settingsService.Update(settings);
        (await settingsService.Get()).FarmingSystem.ShouldBe(FarmingSystem.SuperIntensive);

        var ponds = Resolve<PondAppService>();
        var pondId = await ponds.Create(new PondEditDto
        {
            PrefixId = PrefixId("HP"),
            AreaM2 = 1000m,
            MaxDepthM = 2.0m,
            ConstructionType = PondConstructionType.HdpeLined,
            FarmingSystemOverride = FarmingSystem.SuperIntensive,
        });
        (await ponds.Get(pondId)).FarmingSystem.ShouldBe(FarmingSystem.SuperIntensive);
    }

    [Fact]
    public async Task Fry_delivery_pl_left_subtracts_pl_not_stocked_shortfalls()
    {
        var deliveries = Resolve<FryDeliveryAppService>();
        var hatcheryId = (await Resolve<HatcheryAppService>().GetLookup()).First().Id;
        var createdDelivery = await deliveries.Create(new FryDeliveryEditDto
        {
            HatcheryId = hatcheryId,
            DeliveryDate = Today,
            FryReceiptNo = "SHORT-01",
            PlOrdered = 100_000,
            PlReceived = 100_000,
            PlAgeDays = 12,
            SfscNo = "SFSC-SHORT-01",
            InitialStatus = FryDeliveryStatus.Received,
        });

        var cycles = Resolve<CycleAppService>();
        var stocked = await cycles.CreateBatches(new CreateBatchesInput
        {
            FryDeliveryId = createdDelivery.Id,
            Batches = new List<BatchStockingInput>
            {
                new()
                {
                    PondId = PondId("GP-03"),
                    PlCount = 70_000,
                    StockedAt = DateTime.UtcNow.AddMinutes(-1),
                    TargetHarvestAbwG = 18m,
                    MaxCultureDays = 90,
                    Readings = new List<ReadingInput>
                    {
                        new() { ParameterCode = ParameterCodes.Temperature, Value = 29m },
                        new() { ParameterCode = ParameterCodes.Salinity, Value = 20m },
                        new() { ParameterCode = ParameterCodes.PH, Value = 7.8m },
                        new() { ParameterCode = ParameterCodes.DO, Value = 6m },
                    },
                },
            },
        });

        // Record a 20,000 PL shortfall directly (or via FinishStocking); PlLeft must subtract it (I-02).
        var tenantId = GetTenantId(PilotFarm);
        UsingDbContext(null, c =>
        {
            c.FryDeliveryShortfalls.Add(new FryDeliveryShortfall
            {
                TenantId = tenantId,
                DeliveryId = createdDelivery.Id,
                Reason = ShortfallReason.DeadOnArrival,
                Count = 20_000,
                Note = "Weak bags culled",
            });
            c.SaveChanges();
        });

        var cycle = await cycles.Get(stocked.CycleId);
        cycle.PlStocked.ShouldBe(70_000);
        cycle.PlNotStocked.ShouldBe(20_000);
        cycle.PlLeft.ShouldBe(10_000); // 100,000 - 70,000 - 20,000 shortfall
    }

    [Fact]
    public async Task Standalone_survival_estimate_saves_without_abw_and_initial_survival_feeds_calculator()
    {
        var logs = Resolve<LogAppService>();
        var batchId = BatchId(CurrentBatch);

        var created = await logs.Create(new SaveLogInput
        {
            BatchId = batchId,
            LogType = LogType.GrowthSampling,
            ObservedAt = DateTime.UtcNow.AddMinutes(-2),
            ClientRequestId = Guid.NewGuid(),
            Growth = new GrowthInput { EstimatedSurvivalPct = 82.5m },
        });
        created.Log.AbwG.ShouldBeNull();
        created.Log.Growth.EstimatedSurvivalPct.ShouldBe(82.5m);

        var facts = new BatchFacts
        {
            PlCountStocked = 100_000,
            InitialSurvivalEstimatePct = 90m,
            GrowthSamples = new List<GrowthSampleFact>
            {
                new() { LogId = Guid.NewGuid(), Date = Today.AddDays(-5), ObservedAtUtc = DateTime.UtcNow.AddDays(-5), AbwG = 12m },
                new() { LogId = Guid.NewGuid(), Date = Today.AddDays(-1), ObservedAtUtc = DateTime.UtcNow.AddDays(-1), AbwG = null, EstimatedSurvivalPct = 80m },
            },
        };
        var indWithSample = IndicatorCalculator.Compute(facts, Today);
        indWithSample.LatestAbwG.ShouldBe(12m);
        indWithSample.EstimatedPopulation.ShouldBe(80_000m);

        facts.GrowthSamples.RemoveAt(1);
        var indWithInitial = IndicatorCalculator.Compute(facts, Today);
        indWithInitial.EstimatedPopulation.ShouldBe(90_000m); // falls back to InitialSurvivalEstimatePct
    }

    [Fact]
    public void Indicator_calculator_rounds_abw_to_2dp_guards_zero_feed_fcr_and_handles_same_timestamp_tie()
    {
        IndicatorCalculator.Abw(5002m, 414).ShouldBe(12.08m);
        IndicatorCalculator.Abw(1005m, 100).ShouldBe(10.05m);

        var now = new DateTime(2026, 6, 10, 8, 0, 0, DateTimeKind.Utc);
        var facts = new BatchFacts
        {
            PlCountStocked = 100_000,
            GrowthSamples = new List<GrowthSampleFact>
            {
                new() { LogId = Guid.NewGuid(), Date = new DateOnly(2026, 6, 10), ObservedAtUtc = now, AbwG = 15m },
            },
            Harvests = new List<HarvestFact>
            {
                new()
                {
                    Id = Guid.NewGuid(), Date = new DateOnly(2026, 6, 10), HarvestedAtUtc = now,
                    IsPartial = true, TotalKg = 100m, AbwG = 16m, FinalCount = 6000, UseHarvestAbwForBiomass = true,
                },
            },
        };
        var ind = IndicatorCalculator.Compute(facts, new DateOnly(2026, 6, 10));
        ind.BiomassAbwG.ShouldBe(16m);
        ind.BiomassAbwSource.ShouldBe("Harvest"); // same-timestamp tie matches CurrentAbwG (I-05)
        ind.FinalFcr.ShouldBeNull(); // CumulativeFeedKg == 0
    }

    [Fact]
    public async Task Feeding_sheet_persists_tray_status()
    {
        var feeding = Resolve<FeedingAppService>();
        var batchId = BatchId(CurrentBatch);
        var feedLot = (await Resolve<InventoryAppService>().GetLotOptions(InventoryCategory.Feed)).First();

        var saved = await feeding.Save(new SaveFeedingSessionInput
        {
            BatchId = batchId,
            FeedDate = Today,
            Session = 1,
            Status = FeedingStatus.Fed,
            TrayStatus = FeedingTrayStatus.Consumed,
            ClientRequestId = Guid.NewGuid(),
            Lines = new List<FeedingLineInput> { new() { LotId = feedLot.LotId, Kg = 10m } },
        });
        saved.Session.TrayStatus.ShouldBe(FeedingTrayStatus.Consumed);

        var sheet = await feeding.GetSheet(new GetFeedingSheetInput { BatchId = batchId, FeedDate = Today });
        sheet.Rows.Single(r => r.BatchId == batchId).Sessions.Single(s => s != null && s.Session == 1).TrayStatus.ShouldBe(FeedingTrayStatus.Consumed);
    }

    [Fact]
    public async Task Feeding_keeps_each_trays_leftover_percent_and_sums_them_up()
    {
        // DEC-182, DEC-184: a pond can have two or more feeding trays; each records how much feed was left (0 = cleared,
        // empty = not checked), and the feeding's tray reading is Leftover when any tray had feed left.
        var feeding = Resolve<FeedingAppService>();
        var batchId = BatchId(CurrentBatch);
        var feedLot = (await Resolve<InventoryAppService>().GetLotOptions(InventoryCategory.Feed)).First();
        var saved = await feeding.Save(new SaveFeedingSessionInput
        {
            BatchId = batchId, FeedDate = Today, Session = 2, Status = FeedingStatus.Fed, ClientRequestId = Guid.NewGuid(),
            TrayLeftovers = new List<int?> { 0, 15, null },
            Lines = new List<FeedingLineInput> { new() { LotId = feedLot.LotId, Kg = 8m } },
        });
        saved.Session.TrayStatus.ShouldBe(FeedingTrayStatus.Leftover);
        saved.Session.TrayLeftovers.ShouldBe(new int?[] { 0, 15, null });

        var sheet = await feeding.GetSheet(new GetFeedingSheetInput { BatchId = batchId, FeedDate = Today });
        sheet.Rows.Single(r => r.BatchId == batchId).Sessions.Single(s => s != null && s.Session == 2).TrayLeftovers.Count.ShouldBe(3);

        var cleared = await feeding.Save(new SaveFeedingSessionInput
        {
            BatchId = batchId, FeedDate = Today, Session = 3, Status = FeedingStatus.Fed, ClientRequestId = Guid.NewGuid(),
            TrayLeftovers = new List<int?> { 0, 0 },
            Lines = new List<FeedingLineInput> { new() { LotId = feedLot.LotId, Kg = 8m } },
        });
        cleared.Session.TrayStatus.ShouldBe(FeedingTrayStatus.Cleared);

        await Should.ThrowAsync<UserFriendlyException>(() => feeding.Save(new SaveFeedingSessionInput
        {
            BatchId = batchId, FeedDate = Today, Session = 4, Status = FeedingStatus.Fed, ClientRequestId = Guid.NewGuid(),
            TrayLeftovers = new List<int?> { 120 },
            Lines = new List<FeedingLineInput> { new() { LotId = feedLot.LotId, Kg = 8m } },
        }));
    }

    [Fact]
    public async Task Harvest_containers_have_a_kind_from_the_farm_list_and_may_be_a_customers()
    {
        // DEC-181: Crate and Box to start; a container can belong to a customer.
        var containers = Resolve<ContainerTypeAppService>();
        (await containers.GetKinds()).ShouldBe(new[] { "Crate", "Box" });
        var kinds = await containers.SaveKinds(new SaveContainerKindsInput { Kinds = new List<string> { "Crate", " box ", "Box", "Styro box", "" } });
        kinds.ShouldBe(new[] { "Crate", "box", "Styro box" });
        await Should.ThrowAsync<UserFriendlyException>(() => containers.SaveKinds(new SaveContainerKindsInput { Kinds = new List<string> { " " } }));

        var customerId = (await Resolve<Capstone.Resources.CustomerAppService>().GetAll()).First().Id;
        var id = await containers.Save(new ContainerTypeDto { Name = "Styro box 10 kg", Kind = "Styro box", CustomerId = customerId, NominalKg = 10m });
        var saved = (await containers.GetAll()).Single(t => t.Id == id);
        saved.Kind.ShouldBe("Styro box");
        saved.CustomerId.ShouldBe(customerId);
        saved.CustomerName.ShouldNotBeNullOrWhiteSpace();
        await Should.ThrowAsync<UserFriendlyException>(() => containers.Save(new ContainerTypeDto { Name = "Lost box", Kind = "Box", CustomerId = Guid.NewGuid() }));
    }

    [Fact]
    public async Task Inventory_item_sets_category_default_pack_label_and_accepts_custom_label()
    {
        var inv = Resolve<InventoryAppService>();
        var feedId = await inv.SaveItem(new InventoryItemDto
        {
            Category = InventoryCategory.Feed,
            ProductName = "Test Grower Feed",
            Unit = "kg",
            PackSize = 25m,
        });
        var chemId = await inv.SaveItem(new InventoryItemDto
        {
            Category = InventoryCategory.PondStock,
            ProductName = "Test Disinfectant",
            Unit = "L",
            PackSize = 20m,
        });
        var customId = await inv.SaveItem(new InventoryItemDto
        {
            Category = InventoryCategory.PondStock,
            ProductName = "Test Mineral",
            Unit = "kg",
            PackSize = 5m,
            PackLabel = "bucket",
        });

        var items = await inv.GetItems();
        items.Single(i => i.Id == feedId).PackLabel.ShouldBe("sack");
        items.Single(i => i.Id == chemId).PackLabel.ShouldBe("pack"); // DEC-189: a Pond Stock defaults to pack
        items.Single(i => i.Id == customId).PackLabel.ShouldBe("bucket");
    }

    [Fact]
    public async Task Owner_can_set_farm_id_before_any_harvest_lot_code_and_is_blocked_afterwards()
    {
        // SecondFarm has no harvests yet, so its Owner can set the Farm ID.
        LoginAsSecondFarmOwner();
        var profiles = Resolve<FarmProfileAppService>();
        var before = await profiles.Get();
        before.CanEditFarmId.ShouldBeTrue();
        before.HasHarvestLotCode.ShouldBeFalse();

        var farmLotId = await profiles.SetFarmId(new SetFarmIdInput
        {
            LotAreaCode = 0,
            LotPlaceCode = 12,
            LotFarmNumber = 7,
        });
        farmLotId.ShouldBe("0-12-07");
        var updated = await profiles.Get();
        updated.LotAreaCode.ShouldBe(0);
        updated.LotPlaceCode.ShouldBe(12);
        updated.LotFarmNumber.ShouldBe(7);
        updated.FarmId.ShouldBe("0-12-07");

        // Once a harvest has a LotCode, editing Farm ID is locked.
        LoginAsPilotOwner();
        var pilotTenantId = GetTenantId(PilotFarm);
        UsingDbContext(null, c =>
        {
            var h = c.Harvests.First(x => x.TenantId == pilotTenantId);
            h.LotCode = "26-1-01-01-01-01";
            c.SaveChanges();
        });
        var pilot = await profiles.Get();
        pilot.HasHarvestLotCode.ShouldBeTrue();
        pilot.CanEditFarmId.ShouldBeFalse();
        await Should.ThrowAsync<UserFriendlyException>(() => profiles.SetFarmId(new SetFarmIdInput
        {
            LotAreaCode = 0, LotPlaceCode = 12, LotFarmNumber = 9,
        }));

        // Technician cannot call SetFarmId.
        LoginAsPilotTechnician();
        await Should.ThrowAsync<AbpAuthorizationException>(() => profiles.SetFarmId(new SetFarmIdInput
        {
            LotAreaCode = 0, LotPlaceCode = 12, LotFarmNumber = 9,
        }));
    }

    [Fact]
    public async Task Editing_mortality_log_re_evaluates_high_mortality_flag()
    {
        var logs = Resolve<LogAppService>();
        var batchId = BatchId(CurrentBatch);

        var created = await logs.Create(new SaveLogInput
        {
            BatchId = batchId,
            LogType = LogType.Mortality,
            ObservedAt = DateTime.UtcNow.AddMinutes(-5),
            ClientRequestId = Guid.NewGuid(),
            Mortality = new MortalityInput { Count = 5, Cause = MortalityCause.WaterQuality },
        });
        created.Log.IsHighMortality.ShouldBeFalse();

        var escalated = await logs.Update(new SaveLogInput
        {
            Id = created.Log.Id,
            RowVersion = created.Log.RowVersion,
            BatchId = batchId,
            LogType = LogType.Mortality,
            ObservedAt = created.Log.ObservedAtUtc,
            Mortality = new MortalityInput { Count = 5000, Cause = MortalityCause.WaterQuality },
        });
        escalated.Log.IsHighMortality.ShouldBeTrue();
        escalated.Warnings.ShouldContain(w => w.Kind == "Mortality" || w.Kind == "MortalityCount");

        var corrected = await logs.Update(new SaveLogInput
        {
            Id = escalated.Log.Id,
            RowVersion = escalated.Log.RowVersion,
            BatchId = batchId,
            LogType = LogType.Mortality,
            ObservedAt = escalated.Log.ObservedAtUtc,
            Mortality = new MortalityInput { Count = 5, Cause = MortalityCause.WaterQuality },
        });
        corrected.Log.IsHighMortality.ShouldBeFalse();
    }
}
