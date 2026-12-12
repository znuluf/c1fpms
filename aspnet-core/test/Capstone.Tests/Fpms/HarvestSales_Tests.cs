using Abp.Authorization;
using Abp.UI;
using Capstone.Domain;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.Logbooks;
using Capstone.Logbooks.Dto;
using Capstone.Production;
using Capstone.Production.Dto;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>
/// Step E: Partial / Total harvests, not-sold entries, sale lines per harvest with the customer's
/// accepted kg, payments, due dates and dispatch receipt numbers (AC-14, AC-15; DEC-55, DEC-67, DEC-68).
/// </summary>
public class HarvestSales_Tests : FpmsTestBase
{
    private static DateOnly Today => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));

    private Guid Customer => Q(c => c.Customers.IgnoreQueryFilters().First(b => b.Name.StartsWith("GenSan")).Id);

    private SaveHarvestInput Harvest(HarvestType type, decimal kg) => new()
    {
        BatchId = BatchId(CurrentBatch), HarvestedAt = DateTime.UtcNow.AddHours(-2), HarvestType = type, PondEmptiedConfirmed = type == HarvestType.Total, TotalKg = kg, AbwSampleWeightG = 900, AbwSamplePieces = 100,
    };

    // ---------------------------------------------------------------- harvests
    [Fact]
    public async Task Partial_harvest_keeps_the_batch_stocked_and_estimates_pieces_from_abw()
    {
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(HarvestType.Partial, 300));
        harvest.HarvestedPieces.ShouldBe(33333m); // 300 kg × (1,000 ÷ 9 g ABW)
        harvest.UnaccountedKg.ShouldBe(300m);
        (await Resolve<BatchAppService>().Get(BatchId(CurrentBatch))).Status.ShouldBe(BatchStatus.Stocked);
    }

    [Fact]
    public async Task Pieces_are_estimated_from_abw_and_a_final_count_wins()
    {
        var harvests = Resolve<HarvestAppService>();
        var estimated = await harvests.Create(Harvest(HarvestType.Partial, 90));
        estimated.HarvestedPieces.ShouldBe(10000m); // 90 kg at the harvest ABW (1000 ÷ 9 g)

        var counted = Harvest(HarvestType.Partial, 50);
        counted.FinalCount = 5200;
        (await harvests.Create(counted)).HarvestedPieces.ShouldBe(5200m);
    }

    [Fact]
    public async Task Kg_left_to_sell_is_the_total_less_the_not_sold_kg()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = Harvest(HarvestType.Partial, 100);
        input.Disposals = new List<DisposalInput> { new() { Kg = 10, Reason = DisposalReason.StaffOrHomeUse } };
        var harvest = await harvests.Create(input);
        harvest.UnaccountedKg.ShouldBe(90m);

        // Editing the harvest never replaces its existing disposition history.
        var edit = Harvest(HarvestType.Partial, 100);
        edit.Id = harvest.Id;
        edit.Disposals = new List<DisposalInput> { new() { Kg = 25, Reason = DisposalReason.SpoiledOrLost } };
        var corrected = await harvests.Update(edit);
        corrected.NotSoldKg.ShouldBe(10m);
        corrected.UnaccountedKg.ShouldBe(90m);

        var added = await harvests.RecordDisposal(new RecordDisposalInput { HarvestId = harvest.Id, Kg = 25, Reason = DisposalReason.SpoiledOrLost });
        added.NotSoldKg.ShouldBe(35m);
        added.UnaccountedKg.ShouldBe(65m);

        var history = Q(c => c.HarvestDisposals.IgnoreQueryFilters()
            .Where(d => d.HarvestId == harvest.Id)
            .OrderBy(d => d.CreationTime)
            .Select(d => new { d.Kg, d.IsDeleted, d.CreatorUserId, d.DeleterUserId, d.DeletionTime })
            .ToList());
        history.Count.ShouldBe(2);
        history.All(d => !d.IsDeleted).ShouldBeTrue();
        history[0].Kg.ShouldBe(10m);
        history[0].CreatorUserId.ShouldNotBeNull();
        history[1].Kg.ShouldBe(25m);
        history[1].CreatorUserId.ShouldNotBeNull();

    }

    [Fact]
    public async Task Additional_disposition_entries_are_recorded_without_replacing_prior_entries()
    {
        var harvests = Resolve<HarvestAppService>();
        var harvest = await harvests.Create(Harvest(HarvestType.Partial, 100));

        var first = await harvests.RecordDisposal(new RecordDisposalInput { HarvestId = harvest.Id, Kg = 10, Reason = DisposalReason.StaffOrHomeUse });
        first.NotSoldKg.ShouldBe(10m);
        first.UnaccountedKg.ShouldBe(90m);

        var second = await harvests.RecordDisposal(new RecordDisposalInput { HarvestId = harvest.Id, Kg = 25, Reason = DisposalReason.SpoiledOrLost, Note = "Damaged during handling" });
        second.NotSoldKg.ShouldBe(35m);
        second.UnaccountedKg.ShouldBe(65m);
        second.Disposals.Count.ShouldBe(2);
        second.Disposals.Sum(d => d.Kg).ShouldBe(35m);

        await Should.ThrowAsync<UserFriendlyException>(() => harvests.RecordDisposal(new RecordDisposalInput { HarvestId = harvest.Id, Kg = 66, Reason = DisposalReason.GivenAway }));
    }

    [Fact]
    public async Task A_fully_disposed_and_sold_harvest_is_not_offered_for_another_sale()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = Harvest(HarvestType.Partial, 100);
        input.Disposals = new List<DisposalInput> { new() { Kg = 25, Reason = DisposalReason.StaffOrHomeUse } };
        var harvest = await harvests.Create(input);

        var sales = Resolve<SaleAppService>();
        await sales.Create(new SaveSaleInput
        {
            CustomerId = Customer,
            SaleDate = Today,
            Lines = new() { new() { HarvestId = harvest.Id, Kg = 75, PricePerKg = 200 } },
        });

        (await sales.GetSellableLines(null)).ShouldNotContain(x => x.HarvestId == harvest.Id);
    }

    [Fact]
    public async Task Total_harvest_marks_the_batch_harvested_and_is_the_last_harvest()
    {
        var harvests = Resolve<HarvestAppService>();
        var total = await harvests.Create(Harvest(HarvestType.Total, 1500));
        var batch = await Resolve<BatchAppService>().Get(BatchId(CurrentBatch));
        batch.Status.ShouldBe(BatchStatus.Harvested);

        // No harvest after the Total harvest; a second Total is rejected.
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(Harvest(HarvestType.Partial, 10)));

        // Correcting the Total to Partial returns the batch to Stocked.
        var edit = Harvest(HarvestType.Partial, 1500);
        edit.Id = total.Id;
        await harvests.Update(edit);
        (await Resolve<BatchAppService>().Get(BatchId(CurrentBatch))).Status.ShouldBe(BatchStatus.Stocked);
    }

    private SaveHarvestInput Emergency(decimal kg, bool? shrimpLeft, EmergencyReason? reason, string note = null)
    {
        var input = Harvest(HarvestType.Emergency, kg);
        input.ShrimpLeft = shrimpLeft;
        input.EmergencyReason = reason;
        input.EmergencyNote = note;
        return input;
    }

    [Fact]
    public async Task Emergency_harvest_needs_an_answer_and_a_reason_and_is_never_a_batch_failure()
    {
        var harvests = Resolve<HarvestAppService>();

        // DEC-140: the pond's state and the reason must be said; "Other" needs a few words.
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(Emergency(200, null, EmergencyReason.Weather)));
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(Emergency(200, true, null)));
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(Emergency(200, true, EmergencyReason.Other)));

        var saved = await harvests.Create(Emergency(200, true, EmergencyReason.PoorWaterConditions, "  Dissolved oxygen crashed before dawn  "));
        saved.HarvestType.ShouldBe(HarvestType.Emergency);
        saved.ShrimpLeft.ShouldBe(true);
        saved.EmergencyReason.ShouldBe(EmergencyReason.PoorWaterConditions);
        saved.EmergencyNote.ShouldBe("Dissolved oxygen crashed before dawn");

        // Shrimp are left, so the batch stays active: not Harvested, not Failed, and no final harvest yet.
        var batch = await Resolve<BatchAppService>().Get(BatchId(CurrentBatch));
        batch.Status.ShouldBe(BatchStatus.Stocked);
    }

    [Fact]
    public async Task Emergency_harvest_with_no_shrimp_left_ends_the_batch_and_correcting_it_reopens_it()
    {
        var harvests = Resolve<HarvestAppService>();
        var saved = await harvests.Create(Emergency(1500, false, EmergencyReason.DiseaseConcern, null));
        var batch = await Resolve<BatchAppService>().Get(BatchId(CurrentBatch));
        batch.Status.ShouldBe(BatchStatus.Harvested);

        // Nothing can be harvested after it.
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(Harvest(HarvestType.Partial, 10)));
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(Harvest(HarvestType.Total, 10)));

        // Correcting the answer to "shrimp left" returns the batch to Stocked; correcting it to Partial clears the emergency fields.
        var edit = Emergency(1500, true, EmergencyReason.DiseaseConcern, null);
        edit.Id = saved.Id;
        await harvests.Update(edit);
        (await Resolve<BatchAppService>().Get(BatchId(CurrentBatch))).Status.ShouldBe(BatchStatus.Stocked);

        var partial = Harvest(HarvestType.Partial, 1500);
        partial.Id = saved.Id;
        partial.ShrimpLeft = true;
        partial.EmergencyReason = EmergencyReason.Weather;
        var corrected = await harvests.Update(partial);
        corrected.ShrimpLeft.ShouldBeNull();
        corrected.EmergencyReason.ShouldBeNull();
        corrected.EmergencyNote.ShouldBeNull();
    }

    [Fact]
    public async Task Unsold_kilos_get_a_follow_up_day_from_the_farm_setting_that_the_farmer_can_move()
    {
        // DEC-140: the farm's follow-up period is a setting; a new request reads the saved value.
        var settings = Resolve<FarmSettingsAppService>();
        var farmSettings = await settings.Get();
        farmSettings.UnsoldFollowUpDays.ShouldBe(7); // the starting value, until the farm confirms its own
        farmSettings.UnsoldFollowUpDays = 3;
        await settings.Update(farmSettings);
        var tooLong = await settings.Get();
        tooLong.UnsoldFollowUpDays = 61;
        await Should.ThrowAsync<Exception>(() => settings.Update(tooLong)); // 1 to 60 days only

        var harvests = Resolve<HarvestAppService>();
        var zone = FarmClock.Resolve(FarmClock.DefaultTimeZone);
        var saved = await harvests.Create(Harvest(HarvestType.Partial, 100));
        var harvestDay = FarmClock.LocalDate(saved.HarvestedAtUtc, zone);
        saved.UnaccountedKg.ShouldBe(100m);
        saved.FollowUpOn.ShouldBe(harvestDay.AddDays(3));
        saved.FollowUpDue.ShouldBe(harvestDay.AddDays(3) <= Today);

        // The farmer moves it; a day before the harvest is refused.
        var edit = Harvest(HarvestType.Partial, 100);
        edit.Id = saved.Id;
        edit.FollowUpOn = harvestDay;
        var due = await harvests.Update(edit);
        due.FollowUpOn.ShouldBe(harvestDay);
        due.FollowUpDue.ShouldBeTrue();
        (await Resolve<Dashboard.DashboardAppService>().Get()).UnsoldFollowUps.ShouldContain(f => f.HarvestId == saved.Id && f.UnaccountedKg == 100m);

        edit.FollowUpOn = harvestDay.AddDays(-1);
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Update(edit));

        // Once every kilo is recorded as not sold there is nothing to follow up, and the system never does that by itself.
        edit.FollowUpOn = null;
        await harvests.RecordDisposal(new RecordDisposalInput { HarvestId = saved.Id, Kg = 100, Reason = DisposalReason.StaffOrHomeUse });
        var settled = await harvests.Get(saved.Id);
        settled.UnaccountedKg.ShouldBe(0m);
        settled.FollowUpOn.ShouldBeNull();
        settled.FollowUpDue.ShouldBeFalse();
        (await Resolve<Dashboard.DashboardAppService>().Get()).UnsoldFollowUps.ShouldNotContain(f => f.HarvestId == saved.Id);
    }

    [Fact]
    public async Task A_customers_chosen_price_is_offered_first_on_a_new_sale()
    {
        var settings = Resolve<FarmSettingsAppService>();
        var dto = await settings.Get();
        var plant = Guid.NewGuid();
        dto.BaseGramsPrices = new List<BaseGramsPriceDto>
        {
            new() { Id = Guid.NewGuid(), BasePricePerKg = 210, BaseGrams = 10, StepPerG = 5, IsActive = true },
            new() { Id = plant, Name = "Processing plant", BasePricePerKg = 300, BaseGrams = 12, StepPerG = 10, IsActive = true },
        };
        await settings.Update(dto);

        // DEC-267: chosen on the customer's page, then offered when a sale for the customer starts.
        var customers = Resolve<Capstone.Resources.CustomerAppService>();
        var customer = await customers.Get(Customer);
        customer.DefaultPriceTermsId = plant;
        await customers.Save(customer);
        (await customers.Get(Customer)).DefaultPriceTermsId.ShouldBe(plant);
        (await Resolve<SaleAppService>().GetCustomerPriceTerms(Customer)).DefaultPriceTermsId.ShouldBe(plant);

        // A price that is not the farm's is refused.
        customer = await customers.Get(Customer);
        customer.DefaultPriceTermsId = Guid.NewGuid();
        await Should.ThrowAsync<UserFriendlyException>(() => customers.Save(customer));

        // Once the price is taken out of Farm settings, it is no longer offered.
        dto = await settings.Get();
        dto.BaseGramsPrices = dto.BaseGramsPrices.Where(p => p.Id != plant).ToList();
        await settings.Update(dto);
        (await Resolve<SaleAppService>().GetCustomerPriceTerms(Customer))?.DefaultPriceTermsId.ShouldBeNull();
    }

    [Fact]
    public async Task Farm_base_grams_prices_are_saved_validated_and_available_to_sales()
    {
        var settings = Resolve<FarmSettingsAppService>();
        var dto = await settings.Get();
        dto.BaseGramsPrices = new List<BaseGramsPriceDto>
        {
            new() { Id = Guid.NewGuid(), BasePricePerKg = 210, BaseGrams = 10, StepPerG = 5, IsActive = true },
            new() { Id = Guid.NewGuid(), Name = "  Wet   season ", BasePricePerKg = 250, BaseGrams = 15, StepPerG = 5, IsActive = false },
        };
        await settings.Update(dto);

        var saved = await settings.Get();
        saved.BaseGramsPrices.Count.ShouldBe(2);
        // DEC-210: known by its grams; the label is optional and tidied.
        saved.BaseGramsPrices.Single(x => x.BaseGrams == 10).Name.ShouldBeNull();
        saved.BaseGramsPrices.Single(x => x.BaseGrams == 15).Name.ShouldBe("Wet season");
        saved.BaseGramsPrices.Single(x => x.BaseGrams == 15).IsActive.ShouldBeFalse();

        var available = await Resolve<SaleAppService>().GetBaseGramsPrices();
        available.Count.ShouldBe(1);
        available.Single().BaseGrams.ShouldBe(10m);

        var invalid = await settings.Get();
        invalid.BaseGramsPrices[0].BaseGrams = 0;
        await Should.ThrowAsync<UserFriendlyException>(() => settings.Update(invalid));

        var duplicate = await settings.Get();
        // Two prices at the same grams need different labels.
        duplicate.BaseGramsPrices[1].BaseGrams = 10;
        duplicate.BaseGramsPrices[1].Name = null;
        await Should.ThrowAsync<UserFriendlyException>(() => settings.Update(duplicate));
        duplicate.BaseGramsPrices[1].Name = "Processor";
        await settings.Update(duplicate);
    }

    [Fact]
    public async Task Base_grams_sale_rejects_an_abw_below_the_base_and_calculates_at_or_above_it()
    {
        var belowInput = Harvest(HarvestType.Partial, 100);
        belowInput.AbwSampleWeightG = 800;
        belowInput.AbwSamplePieces = 100; // 8 g < 10 g base ABW
        var belowHarvest = await Resolve<HarvestAppService>().Create(belowInput);

        var ex = await Should.ThrowAsync<UserFriendlyException>(() => Resolve<SaleAppService>().Create(new SaveSaleInput
        {
            CustomerId = Customer,
            SaleDate = Today,
            Lines = new()
            {
                new()
                {
                    HarvestId = belowHarvest.Id, Kg = 100, PricePerKg = 200,
                    PriceMethod = PriceMethod.BaseGrams, BasePricePerKg = 210, BaseGrams = 10, StepPerG = 5,
                },
            },
        }));
        ex.Message.ShouldContain("is below Base-10");

        var aboveInput = Harvest(HarvestType.Partial, 100);
        aboveInput.AbwSampleWeightG = 5002;
        aboveInput.AbwSamplePieces = 414; // 12.08 g >= 10 g base ABW
        var aboveHarvest = await Resolve<HarvestAppService>().Create(aboveInput);

        var sale = await Resolve<SaleAppService>().Create(new SaveSaleInput
        {
            CustomerId = Customer,
            SaleDate = Today,
            Lines = new()
            {
                new()
                {
                    HarvestId = aboveHarvest.Id, Kg = 100, PricePerKg = 220.40m,
                    PriceMethod = PriceMethod.BaseGrams, BasePricePerKg = 210, BaseGrams = 10, StepPerG = 5,
                },
            },
        });

        var saved = sale.Lines.Single();
        saved.PriceMethod.ShouldBe(PriceMethod.BaseGrams);
        saved.PriceAbwG.ShouldBe(12.08m);
        saved.PricePerKg.ShouldBe(220.40m);
        SaleLine.BaseGramsPrice(210m, 10m, 5m, 12.08m).ShouldBe(220.40m);
    }

    [Fact]
    public async Task Harvest_rules_reject_bad_counts_and_dates()
    {
        var harvests = Resolve<HarvestAppService>();
        var tooMany = Harvest(HarvestType.Partial, 100);
        tooMany.FinalCount = 999999;
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(tooMany));
        var early = Harvest(HarvestType.Partial, 100);
        early.HarvestedAt = new DateTime(2026, 9, 1, 0, 0, 0, DateTimeKind.Utc); // before stocking on 15 Sep
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(early));
    }

    [Fact]
    public async Task Not_sold_entries_account_for_harvest_and_close_check_lists_the_rest()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = Harvest(HarvestType.Total, 200);
        input.Disposals = new() { new() { Kg = 15, Reason = DisposalReason.StaffOrHomeUse }, new() { Kg = 5, Reason = DisposalReason.SpoiledOrLost, Note = "Crushed in the net" } };
        var harvest = await harvests.Create(input);
        harvest.NotSoldKg.ShouldBe(20m);
        harvest.UnaccountedKg.ShouldBe(180m);

        var sale = await Resolve<SaleAppService>().Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today,
            Lines = new() { new() { HarvestId = harvest.Id, Kg = 170, PricePerKg = 260 } },
        });
        sale.Total.ShouldBe(44200m);

        var check = await Resolve<BatchAppService>().GetCloseCheck(BatchId(CurrentBatch));
        check.HarvestedKg.ShouldBe(200m);
        check.SoldKg.ShouldBe(170m);
        check.NotSoldKg.ShouldBe(20m);
        check.UnaccountedKg.ShouldBe(10m);

        // Dispositions are append-only. A further 35 kg entry would exceed the remaining balance.
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.RecordDisposal(
            new RecordDisposalInput { HarvestId = harvest.Id, Kg = 35, Reason = DisposalReason.GivenAway }));
    }

    [Fact]
    public async Task A_harvest_total_cannot_drop_below_what_was_sold()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = Harvest(HarvestType.Partial, 300);
        var harvest = await harvests.Create(input);
        await Resolve<SaleAppService>().Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { new() { HarvestId = harvest.Id, Kg = 200, PricePerKg = 210 } },
        });

        input.Id = harvest.Id;
        input.TotalKg = 150;
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Update(input));

        // Raising the harvest total above the sold amount keeps the sale.
        input.TotalKg = 280;
        var updated = await harvests.Update(input);
        updated.SoldKg.ShouldBe(200m);
        updated.UnaccountedKg.ShouldBe(80m);
    }

    // ---------------------------------------------------------------- sales
    [Fact]
    public async Task Sale_form_offers_the_kg_left_after_sales_and_not_sold_entries()
    {
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(HarvestType.Partial, 100));
        await Resolve<HarvestAppService>().RecordDisposal(new RecordDisposalInput
        {
            HarvestId = harvest.Id, Kg = 25, Reason = DisposalReason.StaffOrHomeUse,
        });

        var sales = Resolve<SaleAppService>();
        var sellable = (await sales.GetSellableLines(null)).Single(x => x.HarvestId == harvest.Id);
        sellable.Kg.ShouldBe(100m);
        sellable.HarvestAvailableKg.ShouldBe(75m);

        await Should.ThrowAsync<UserFriendlyException>(() => sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { new() { HarvestId = harvest.Id, Kg = 76, PricePerKg = 200 } },
        }));

        var accepted = await sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { new() { HarvestId = harvest.Id, Kg = 75, PricePerKg = 200 } },
        });
        accepted.TotalKg.ShouldBe(75m);
        (await sales.GetSellableLines(null)).ShouldNotContain(x => x.HarvestId == harvest.Id);
    }

    [Fact]
    public async Task Sale_cannot_exceed_the_kg_left_in_a_harvest()
    {
        var sales = Resolve<SaleAppService>();
        // The seeded sale already sold all 2,500 kg of the reference harvest.
        var seeded = Q(c => c.Harvests.IgnoreQueryFilters().Single(h => h.TotalKg == 2500m).Id);
        await Should.ThrowAsync<UserFriendlyException>(() => sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = new DateOnly(2026, 9, 9), Lines = new() { new() { HarvestId = seeded, Kg = 1, PricePerKg = 380 } },
        }));
        (await sales.GetSellableLines(null)).ShouldNotContain(l => l.HarvestId == seeded);
    }

    [Fact]
    public async Task A_sale_sells_from_one_harvest_and_gets_a_dispatch_receipt_number()
    {
        var harvests = Resolve<HarvestAppService>();
        var first = await harvests.Create(Harvest(HarvestType.Partial, 100));
        var secondInput = Harvest(HarvestType.Partial, 80);
        secondInput.HarvestedAt = DateTime.UtcNow.AddHours(-1);
        var second = await harvests.Create(secondInput);

        var sales = Resolve<SaleAppService>();
        // DEC-158: one harvest per sale; a sale from two harvests is refused.
        var ex = await Should.ThrowAsync<UserFriendlyException>(() => sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today,
            Lines = new()
            {
                new() { HarvestId = first.Id, Kg = 100, PricePerKg = 240 },
                new() { HarvestId = second.Id, Kg = 70, PricePerKg = 250 },
            },
        }));
        ex.Message.ShouldContain("one harvest");

        var sale = await sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, DueDate = Today.AddDays(15), PaymentTerms = "15 days",
            Lines = new() { new() { HarvestId = first.Id, Kg = 100, PricePerKg = 240 } },
            InitialPayment = new PaymentInput { PaidOn = Today, Amount = 10000, Method = "Cash" },
        });
        sale.DispatchReceiptNo.ShouldBe($"DR-{Today:yyyy}-0001");
        sale.Total.ShouldBe(24000m); // 100 × 240
        sale.Paid.ShouldBe(10000m);
        sale.PaymentStatus.ShouldBe(PaymentStatus.Partial);
        sale.DocumentNotice.ShouldContain("not an official receipt");

        var next = await sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { new() { HarvestId = second.Id, Kg = 10, PricePerKg = 250 } },
        });
        next.DispatchReceiptNo.ShouldBe($"DR-{Today:yyyy}-0002");

        // The harvest's own sales (DEC-158).
        var ofFirst = await sales.GetAll(new GetSalesInput { HarvestId = first.Id, MaxResultCount = 10 });
        ofFirst.Items.Select(s => s.Id).ShouldBe(new[] { sale.Id });
    }

    [Fact]
    public async Task Revenue_uses_the_customers_accepted_kg_and_a_large_difference_warns()
    {
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(HarvestType.Partial, 100));
        var sale = await Resolve<SaleAppService>().Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today,
            Lines = new() { new() { HarvestId = harvest.Id, Kg = 100, CustomerAcceptedKg = 85, PricePerKg = 200 } },
        });
        sale.Total.ShouldBe(17000m); // 85 kg × ₱200
        sale.Lines.Single().CustomerAcceptedKg.ShouldBe(85m);
        sale.Warnings.ShouldContain(w => w.Kind == "CustomerWeight"); // 15% > 10% †

        // FCR and yield keep the farm weight: the harvest is still 100 kg.
        (await Resolve<HarvestAppService>().Get(harvest.Id)).SoldKg.ShouldBe(100m);
    }

    [Fact]
    public async Task Payments_due_dates_and_overdue()
    {
        var sales = Resolve<SaleAppService>();
        var seeded = (await sales.GetAll(new GetSalesInput())).Items.Single(s => s.DispatchReceiptNo == "SR-2026-0001");
        seeded.Total.ShouldBe(930000m);
        seeded.Paid.ShouldBe(500000m);
        seeded.PaymentStatus.ShouldBe(PaymentStatus.Partial);
        seeded.IsOverdue.ShouldBeTrue(); // due 23 Sep, still partly paid
        (await sales.GetAll(new GetSalesInput { OverdueOnly = true })).Items.ShouldContain(s => s.Id == seeded.Id);

        await Should.ThrowAsync<UserFriendlyException>(() => sales.AddPayment(new AddPaymentInput { SaleId = seeded.Id, PaidOn = new DateOnly(2026, 9, 1), Amount = 1 }));
        var paid = await sales.AddPayment(new AddPaymentInput { SaleId = seeded.Id, PaidOn = new DateOnly(2026, 9, 20), Amount = 430000, Method = "Bank transfer" });
        paid.PaymentStatus.ShouldBe(PaymentStatus.Paid);
        paid.IsOverdue.ShouldBeFalse();
        paid.Payments.Count.ShouldBe(2);
        paid.Warnings.ShouldNotContain(w => w.Kind == "Overpayment");

        var over = await sales.AddPayment(new AddPaymentInput { SaleId = seeded.Id, PaidOn = new DateOnly(2026, 9, 21), Amount = 100 });
        over.Overpaid.ShouldBe(100m);
        over.Warnings.ShouldContain(w => w.Kind == "Overpayment" && w.Message.Contains("Payments (₱930,100.00)") && w.Message.Contains("sale total (₱930,000.00)"));
    }

    [Fact]
    public async Task Initial_payment_warns_only_when_it_exceeds_the_sale_total()
    {
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(HarvestType.Partial, 200));
        var sales = Resolve<SaleAppService>();
        SaveSaleInput Sale(decimal payment) => new()
        {
            CustomerId = Customer,
            SaleDate = Today,
            Lines = new() { new() { HarvestId = harvest.Id, Kg = 50, PricePerKg = 200 } },
            InitialPayment = new PaymentInput { PaidOn = Today, Amount = payment, Method = "Cash" },
        };

        var exact = await sales.Create(Sale(10000));
        exact.Total.ShouldBe(10000m);
        exact.Warnings.ShouldNotContain(w => w.Kind == "Overpayment");

        var over = await sales.Create(Sale(10001));
        over.Overpaid.ShouldBe(1m);
        over.Warnings.ShouldContain(w => w.Kind == "Overpayment" && w.Message.Contains("Payments (₱10,001.00)") && w.Message.Contains("sale total (₱10,000.00)"));
    }

    [Fact]
    public async Task Due_date_cannot_be_before_the_sale_date()
    {
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(HarvestType.Partial, 100));
        await Should.ThrowAsync<UserFriendlyException>(() => Resolve<SaleAppService>().Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, DueDate = Today.AddDays(-1),
            Lines = new() { new() { HarvestId = harvest.Id, Kg = 10, PricePerKg = 200 } },
        }));
    }

    [Fact]
    public async Task A_voided_sale_frees_its_kg_and_keeps_its_number()
    {
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(HarvestType.Partial, 100));
        var sales = Resolve<SaleAppService>();
        var sale = await sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { new() { HarvestId = harvest.Id, Kg = 100, PricePerKg = 200 } },
        });
        LoginAsPilotTechnician();
        await Should.ThrowAsync<AbpAuthorizationException>(() => sales.Void(new VoidSaleInput { Id = sale.Id, Reason = "x" }));
        LoginAsPilotOwner();
        await sales.Void(new VoidSaleInput { Id = sale.Id, Reason = "Customer cancelled" });
        (await Resolve<HarvestAppService>().Get(harvest.Id)).SoldKg.ShouldBe(0m);
        Q(c => c.Sales.IgnoreQueryFilters().Single(s => s.Id == sale.Id).VoidReason).ShouldBe("Customer cancelled");

        var again = await sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { new() { HarvestId = harvest.Id, Kg = 100, PricePerKg = 205 } },
        });
        again.DispatchReceiptNo.ShouldNotBe(sale.DispatchReceiptNo);
    }

    // ---------------------------------------------------------------- voiding a harvest (DEC-243)
    [Fact]
    public async Task The_owner_voids_a_harvest_with_a_reason_and_its_lot_code_is_not_reused()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = Harvest(HarvestType.Partial, 120);
        input.Disposals = new List<DisposalInput> { new() { Kg = 5, Reason = DisposalReason.StaffOrHomeUse } };
        var wrong = await harvests.Create(input);
        wrong.CanVoid.ShouldBeTrue();

        LoginAsPilotTechnician();
        await Should.ThrowAsync<AbpAuthorizationException>(() => harvests.Void(new VoidHarvestInput { Id = wrong.Id, Reason = "Entered twice" }));
        LoginAsPilotOwner();
        await ThrowsAny(() => harvests.Void(new VoidHarvestInput { Id = wrong.Id, Reason = "  " }));

        await harvests.Void(new VoidHarvestInput { Id = wrong.Id, Reason = "Entered twice", RowVersion = wrong.RowVersion });
        (await harvests.GetList(new GetHarvestsInput { BatchId = BatchId(CurrentBatch) })).Items.ShouldNotContain(h => h.Id == wrong.Id);
        Q(c => c.Harvests.IgnoreQueryFilters().Single(h => h.Id == wrong.Id).VoidReason).ShouldBe("Entered twice");
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Void(new VoidHarvestInput { Id = wrong.Id, Reason = "Again" }));

        var next = await harvests.Create(Harvest(HarvestType.Partial, 120));
        if (wrong.LotCode != null)
        {
            next.LotCode.ShouldNotBe(wrong.LotCode);
        }
    }

    [Fact]
    public async Task Voiding_a_total_harvest_returns_the_batch_to_stocked()
    {
        var harvests = Resolve<HarvestAppService>();
        var total = await harvests.Create(Harvest(HarvestType.Total, 800));
        (await Resolve<BatchAppService>().Get(BatchId(CurrentBatch))).Status.ShouldBe(BatchStatus.Harvested);

        await harvests.Void(new VoidHarvestInput { Id = total.Id, Reason = "Wrong pond", RowVersion = total.RowVersion });
        (await Resolve<BatchAppService>().Get(BatchId(CurrentBatch))).Status.ShouldBe(BatchStatus.Stocked);
        (await harvests.Create(Harvest(HarvestType.Partial, 50))).TotalKg.ShouldBe(50m);
    }

    [Fact]
    public async Task A_sold_harvest_is_voided_only_after_its_sale()
    {
        var harvests = Resolve<HarvestAppService>();
        var harvest = await harvests.Create(Harvest(HarvestType.Partial, 100));
        var sales = Resolve<SaleAppService>();
        var sale = await sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { new() { HarvestId = harvest.Id, Kg = 60, PricePerKg = 200 } },
        });

        var refused = await Should.ThrowAsync<UserFriendlyException>(() => harvests.Void(new VoidHarvestInput { Id = harvest.Id, Reason = "Entered twice" }));
        refused.Message.ShouldContain(sale.DispatchReceiptNo);

        await sales.Void(new VoidSaleInput { Id = sale.Id, Reason = "Harvest entered twice" });
        await harvests.Void(new VoidHarvestInput { Id = harvest.Id, Reason = "Entered twice" });
        Q(c => c.Harvests.IgnoreQueryFilters().Single(h => h.Id == harvest.Id).IsDeleted).ShouldBeTrue();
    }

    [Fact]
    public async Task A_harvest_is_not_voided_on_a_closed_batch_or_once_the_pond_is_being_prepared()
    {
        var harvests = Resolve<HarvestAppService>();
        var total = await harvests.Create(Harvest(HarvestType.Total, 500));
        var batchId = BatchId(CurrentBatch);
        var pondId = Q(c => c.PondBatches.IgnoreQueryFilters().Single(b => b.Id == batchId).PondId);

        await Resolve<Capstone.Ponds.PondAppService>().AddPreparationEntry(new Capstone.Ponds.AddPreparationEntryInput { PondId = pondId, ObservedAt = DateTime.UtcNow.AddMinutes(-30), Description = "Drained and limed" });
        var prepared = await Should.ThrowAsync<UserFriendlyException>(() => harvests.Void(new VoidHarvestInput { Id = total.Id, Reason = "Wrong pond" }));
        prepared.Message.ShouldContain("preparation");

        await harvests.RecordDisposal(new RecordDisposalInput { HarvestId = total.Id, Kg = 500, Reason = DisposalReason.StaffOrHomeUse });
        var batches = Resolve<BatchAppService>();
        var batch = await batches.Get(batchId);
        await batches.Close(new CloseBatchInput { Id = batchId, ConfirmReadOnly = true, RowVersion = batch.RowVersion });
        var closed = await Should.ThrowAsync<UserFriendlyException>(() => harvests.Void(new VoidHarvestInput { Id = total.Id, Reason = "Wrong pond" }));
        closed.Message.ShouldNotContain("preparation");
        (await harvests.Get(total.Id)).CanVoid.ShouldBeFalse();
    }

    [Fact]
    public async Task A_closed_batch_rejects_sale_creation_correction_and_voiding()
    {
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(HarvestType.Total, 100));
        var sales = Resolve<SaleAppService>();
        var sale = await sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today,
            Lines = new() { new() { HarvestId = harvest.Id, Kg = 100, PricePerKg = 200 } },
        });

        var batches = Resolve<BatchAppService>();
        var batchId = BatchId(CurrentBatch);
        var batch = await batches.Get(batchId);
        await batches.Close(new CloseBatchInput { Id = batchId, ConfirmReadOnly = true, RowVersion = batch.RowVersion });

        await Should.ThrowAsync<UserFriendlyException>(() => sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today,
            Lines = new() { new() { HarvestId = harvest.Id, Kg = 1, PricePerKg = 200 } },
        }));
        await Should.ThrowAsync<UserFriendlyException>(() => sales.Update(new SaveSaleInput
        {
            Id = sale.Id, RowVersion = sale.RowVersion, CustomerId = Customer, SaleDate = Today,
            Lines = new() { new() { HarvestId = harvest.Id, Kg = 100, PricePerKg = 205 } },
        }));
        await Should.ThrowAsync<UserFriendlyException>(() => sales.Void(new VoidSaleInput { Id = sale.Id, Reason = "Customer cancelled" }));

        var check = await batches.GetCloseCheck(batchId);
        check.SoldKg.ShouldBe(100m);
        check.UnaccountedKg.ShouldBe(0m);
        (await sales.Get(sale.Id)).TotalKg.ShouldBe(100m);
    }

    [Fact]
    public async Task A_closed_batch_rejects_additional_not_sold_dispositions()
    {
        var harvest = await Resolve<HarvestAppService>().Create(Harvest(HarvestType.Total, 100));
        await Resolve<SaleAppService>().Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today,
            Lines = new() { new() { HarvestId = harvest.Id, Kg = 100, PricePerKg = 200 } },
        });

        var batches = Resolve<BatchAppService>();
        var batchId = BatchId(CurrentBatch);
        var batch = await batches.Get(batchId);
        await batches.Close(new CloseBatchInput { Id = batchId, ConfirmReadOnly = true, RowVersion = batch.RowVersion });

        await Should.ThrowAsync<UserFriendlyException>(() => Resolve<HarvestAppService>().RecordDisposal(
            new RecordDisposalInput { HarvestId = harvest.Id, Kg = 1, Reason = DisposalReason.SpoiledOrLost }));

        var check = await batches.GetCloseCheck(batchId);
        check.SoldKg.ShouldBe(100m);
        check.NotSoldKg.ShouldBe(0m);
        check.UnaccountedKg.ShouldBe(0m);
    }

    [Fact]
    public async Task Dispatch_receipt_shows_the_bfar_registration_number()
    {
        UsingDbContext(context =>
        {
            var tenantId = GetTenantId(PilotFarm);
            var preset = context.DocumentPresets.IgnoreQueryFilters().Single(p => p.TenantId == tenantId && p.IsFarmRegistration);
            context.ComplianceDocuments.Add(new Compliance.ComplianceDocument
            {
                TenantId = tenantId, CategoryId = preset.CategoryId, PresetId = preset.Id, Title = preset.Name, DocumentNumber = "BFAR-XII-2026-0042",
                IssueDate = new DateOnly(2026, 1, 10), ExpiryDate = new DateOnly(2027, 1, 9),
            });
        });
        var sale = (await Resolve<SaleAppService>().GetAll(new GetSalesInput())).Items.First();
        (await Resolve<SaleAppService>().Get(sale.Id)).BfarRegistrationNo.ShouldBe("BFAR-XII-2026-0042");
    }
}
