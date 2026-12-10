using Abp.UI;
using Capstone.Domain;
using Capstone.Harvests;
using Capstone.Sales;
using Capstone.Production;
using Capstone.Production.Dto;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>
/// DEC-80: the harvest tally sheet. An optional crate tally sets the harvest's total kg and boxes, an optional ABW sample
/// sets its ABW, and a sale line can be priced from a base price at a base ABW plus a step per gram. The worked example is
/// the partner farm's sheet: 16 crates of 30 kg and one of 23 kg = 503 kg; 5,002 g ÷ 414 pcs = 12.08 g;
/// ₱210 at 10 g + ₱5/g → ₱220.40/kg; 503 × 220.40 = ₱110,861.20.
/// </summary>
public class HarvestTally_Tests : FpmsTestBase
{
    private static DateOnly Today => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));


    private Guid Customer => Q(c => c.Customers.IgnoreQueryFilters().First(b => b.Name.StartsWith("GenSan")).Id);

    /// <summary>The tally sheet's harvest: the total kg passed in is ignored because the crates decide it.</summary>
    private SaveHarvestInput TallySheet() => new()
    {
        BatchId = BatchId(CurrentBatch), HarvestedAt = DateTime.UtcNow.AddHours(-2), HarvestType = HarvestType.Partial, TotalKg = 1,
        AbwSampleWeightG = 5002, AbwSamplePieces = 414,
        Crates = Enumerable.Repeat(30m, 16).Append(23m).Select(kg => new CrateInput { Kg = kg }).ToList(),
    };

    private static SaleLineInput BaseGramsLine(Guid harvestId, decimal price) => new()
    {
        HarvestId = harvestId, Kg = 503, PricePerKg = price,
        PriceMethod = PriceMethod.BaseGrams, BasePricePerKg = 210, BaseGrams = 10, StepPerG = 5,
    };

    [Fact]
    public void Base_abw_price_rounds_the_abw_then_the_price()
    {
        SaleLine.BaseGramsPrice(210, 10, 5, 12.08m).ShouldBe(220.40m);
        SaleLine.BaseGramsPrice(210, 10, 5, 5002m / 414m).ShouldBe(220.40m); // 12.0821 g is priced as 12.08 g, as on the sheet
        SaleLine.BaseGramsPrice(210, 10, 5, 9.5m).ShouldBe(207.50m);         // below the base ABW lowers the price
        Harvest.AbwFromSample(5002, 414).ShouldBe(12.08m);
    }

    [Fact]
    public async Task Crate_tally_sets_total_and_boxes_and_the_sample_sets_abw()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        harvest.TotalKg.ShouldBe(503m);
        harvest.Boxes.ShouldBe(17);
        harvest.AbwG.ShouldBe(12.08m);
        harvest.UseHarvestAbwForBiomass.ShouldBeTrue(); // Default is Yes for a new Partial harvest.
        harvest.AbwSampleWeightG.ShouldBe(5002m);
        harvest.AbwSamplePieces.ShouldBe(414);
        harvest.Crates.Select(c => c.CrateNo).ShouldBe(Enumerable.Range(1, 17));
        harvest.Crates.Last().Kg.ShouldBe(23m);
    }

    [Fact]
    public async Task Partial_harvest_can_opt_out_of_using_its_abw_for_remaining_biomass()
    {
        var input = TallySheet();
        input.UseHarvestAbwForBiomass = false;

        var harvest = await Resolve<HarvestAppService>().Create(input);

        harvest.UseHarvestAbwForBiomass.ShouldBeFalse();
        (await Resolve<HarvestAppService>().Get(harvest.Id)).UseHarvestAbwForBiomass.ShouldBeFalse();
    }

    [Fact]
    public async Task Disposition_history_shows_its_recorder_and_cannot_be_edited_or_deleted()
    {
        var input = TallySheet();
        input.Crates = new List<CrateInput>();
        input.TotalKg = 100;
        input.Boxes = 1;
        var harvest = await Resolve<HarvestAppService>().Create(input);
        var saved = await Resolve<HarvestAppService>().RecordDisposal(new RecordDisposalInput
        {
            HarvestId = harvest.Id, Kg = 10, Reason = DisposalReason.StaffOrHomeUse,
        });
        var disposal = saved.Disposals.Single();
        disposal.RecordedBy.ShouldNotBeNullOrWhiteSpace();
        disposal.CreationTime.ShouldBeGreaterThan(DateTime.MinValue);

        await Should.ThrowAsync<InvalidOperationException>(() => UsingDbContextAsync(async context =>
        {
            var existing = await context.HarvestDisposals.SingleAsync(d => d.Id == disposal.Id);
            existing.Note = "Attempted correction";
        }));

        await Should.ThrowAsync<InvalidOperationException>(() => UsingDbContextAsync(async context =>
        {
            var existing = await context.HarvestDisposals.SingleAsync(d => d.Id == disposal.Id);
            existing.IsDeleted = true;
        }));
    }

    [Fact]
    public async Task Batch_cannot_close_until_every_harvested_kilogram_is_sold_or_disposed()
    {
        var input = TallySheet();
        input.HarvestType = HarvestType.Total;
        input.PondEmptiedConfirmed = true;
        var harvest = await Resolve<HarvestAppService>().Create(input);
        var batches = Resolve<BatchAppService>();

        var check = await batches.GetCloseCheck(input.BatchId);
        check.HarvestedKg.ShouldBe(503m);
        check.UnaccountedKg.ShouldBe(503m);

        var blocked = await Should.ThrowAsync<UserFriendlyException>(() => batches.Close(new CloseBatchInput
        {
            Id = input.BatchId, ConfirmReadOnly = true,
        }));
        blocked.Message.ShouldContain("503");
        Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.Id == input.BatchId).Select(b => (int)b.Status).Single()).ShouldBe(3); // Still Harvested

        await Resolve<HarvestAppService>().RecordDisposal(new RecordDisposalInput
        {
            HarvestId = harvest.Id, Kg = 503, Reason = DisposalReason.StaffOrHomeUse,
        });

        check = await batches.GetCloseCheck(input.BatchId);
        check.NotSoldKg.ShouldBe(503m);
        check.UnaccountedKg.ShouldBe(0m);

        await batches.Close(new CloseBatchInput { Id = input.BatchId, ConfirmReadOnly = true });
        Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.Id == input.BatchId).Select(b => (int)b.Status).Single()).ShouldBe(5); // Closed
    }

    [Fact]
    public async Task A_legacy_failed_status_without_its_historical_incident_record_cannot_accept_a_harvest()
    {
        var batchId = BatchId(CurrentBatch);
        await UsingDbContextAsync(async context =>
        {
            var batch = await context.PondBatches.SingleAsync(b => b.Id == batchId);
            batch.Status = BatchStatus.Failed;
        });

        var error = await Should.ThrowAsync<UserFriendlyException>(() => Resolve<HarvestAppService>().Create(TallySheet()));
        error.Message.ShouldContain("Failed");
        Q(c => c.Harvests.IgnoreQueryFilters().Count(h => h.BatchId == batchId)).ShouldBe(0);
    }

    [Fact]
    public async Task A_legacy_failed_status_without_its_historical_incident_record_cannot_be_closed()
    {
        var batchId = BatchId(CurrentBatch);
        await UsingDbContextAsync(async context =>
        {
            var batch = await context.PondBatches.SingleAsync(b => b.Id == batchId);
            batch.Status = BatchStatus.Failed;
        });

        var error = await Should.ThrowAsync<UserFriendlyException>(() => Resolve<BatchAppService>().Close(new CloseBatchInput
        {
            Id = batchId, ConfirmReadOnly = true,
        }));
        error.Message.ShouldContain("Only a Harvested batch can be closed.");
    }

    [Fact]
    public async Task Final_harvest_requires_explicit_confirmation_that_the_pond_is_empty()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = TallySheet();
        input.HarvestType = HarvestType.Total;

        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(input));

        input.PondEmptiedConfirmed = true;
        var harvest = await harvests.Create(input);
        harvest.HarvestType.ShouldBe(HarvestType.Total);

        Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.Id == input.BatchId).Select(b => (int)b.Status).Single()).ShouldBe(3); // Harvested
    }

    [Fact]
    public async Task Correcting_a_final_harvest_to_partial_returns_the_batch_to_stocked()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = TallySheet();
        input.HarvestType = HarvestType.Total;
        input.PondEmptiedConfirmed = true;
        var saved = await harvests.Create(input);

        input.Id = saved.Id;
        input.RowVersion = saved.RowVersion;
        input.HarvestType = HarvestType.Partial;
        input.PondEmptiedConfirmed = false;
        var corrected = await harvests.Update(input);

        corrected.HarvestType.ShouldBe(HarvestType.Partial);
        Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.Id == input.BatchId).Select(b => b.Status).Single())
            .ShouldBe(BatchStatus.Stocked);
    }

    [Fact]
    public async Task Emergency_harvest_with_no_shrimp_left_completes_the_batch_without_a_failure_status()
    {
        var input = TallySheet();
        input.HarvestType = HarvestType.Emergency;
        input.ShrimpLeft = false;
        input.EmergencyReason = EmergencyReason.PoorWaterConditions;

        var harvest = await Resolve<HarvestAppService>().Create(input);
        harvest.HarvestType.ShouldBe(HarvestType.Emergency);
        harvest.ShrimpLeft.ShouldBe(false);
        harvest.EmergencyReason.ShouldBe(EmergencyReason.PoorWaterConditions);

        Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.Id == input.BatchId).Select(b => (int)b.Status).Single()).ShouldBe(3); // Harvested
    }

    [Fact]
    public async Task Emergency_harvest_with_shrimp_left_keeps_the_batch_stocked()
    {
        var input = TallySheet();
        input.HarvestType = HarvestType.Emergency;
        input.ShrimpLeft = true;
        input.EmergencyReason = EmergencyReason.Weather;

        var harvest = await Resolve<HarvestAppService>().Create(input);
        harvest.HarvestType.ShouldBe(HarvestType.Emergency);
        harvest.ShrimpLeft.ShouldBe(true);

        Q(c => c.PondBatches.IgnoreQueryFilters().Where(b => b.Id == input.BatchId).Select(b => (int)b.Status).Single()).ShouldBe(2); // Stocked
    }

    [Fact]
    public async Task Editing_the_crates_replaces_the_tally_and_removing_them_keeps_the_typed_total()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = TallySheet();
        var harvest = await harvests.Create(input);

        input.Id = harvest.Id;
        input.Crates = new() { new() { Kg = 300 }, new() { Kg = 203 } };
        var edited = await harvests.Update(input);
        edited.Crates.Count.ShouldBe(2);
        edited.TotalKg.ShouldBe(503m);
        edited.Boxes.ShouldBe(2);
        Q(c => c.HarvestCrates.IgnoreQueryFilters().Count(x => x.HarvestId == harvest.Id)).ShouldBe(2);

        input.Crates = new List<CrateInput>();
        input.TotalKg = 510;
        input.Boxes = 20;
        var totalOnly = await harvests.Update(input);
        totalOnly.Crates.ShouldBeEmpty();
        totalOnly.TotalKg.ShouldBe(510m);
        totalOnly.Boxes.ShouldBe(20);
    }

    [Fact]
    public async Task Half_a_sample_or_an_impossible_abw_is_rejected()
    {
        var harvests = Resolve<HarvestAppService>();
        var half = TallySheet();
        half.AbwSamplePieces = null;
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(half));

        var none = TallySheet();
        none.AbwSampleWeightG = null;
        none.AbwSamplePieces = null;
        none.AbwG = 12; // a typed ABW no longer replaces the sample (DEC-144)
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(none));

        var kilograms = TallySheet();
        kilograms.AbwSampleWeightG = 5002;
        kilograms.AbwSamplePieces = 4; // 1,250 g per piece: the weight was not in grams
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(kilograms));
    }

    [Fact]
    public async Task Container_types_keep_list_order_and_unique_names()
    {
        var types = Resolve<ContainerTypeAppService>();
        var banyera = await types.Save(new ContainerTypeDto { Name = "Banyera", NominalKg = 30 });
        await types.Save(new ContainerTypeDto { Name = "Tub", NominalKg = 10, TareKg = 1.2m });

        var all = await types.GetAll();
        all.Single(t => t.Id == banyera).SortOrder.ShouldBe(1);

        await Should.ThrowAsync<UserFriendlyException>(() => types.Save(new ContainerTypeDto { Name = "Banyera" }));
        await Should.ThrowAsync<UserFriendlyException>(() => types.Save(new ContainerTypeDto { Name = "Heavy tub", NominalKg = 5, TareKg = 6 }));
    }

    [Fact]
    public async Task A_container_with_an_empty_weight_gives_net_kg_and_keeps_its_saved_tare()
    {
        var types = Resolve<ContainerTypeAppService>();
        var tub = await types.Save(new ContainerTypeDto { Name = "Tub", NominalKg = 30, TareKg = 1.2m });
        var harvests = Resolve<HarvestAppService>();
        var input = TallySheet();
        input.Crates = new() { new() { Kg = 31.2m, ContainerTypeId = tub }, new() { Kg = 31.2m, ContainerTypeId = tub }, new() { Kg = 20 } };

        var harvest = await harvests.Create(input);
        harvest.TotalKg.ShouldBe(80m); // 30 + 30 net, plus 20 kg weighed without a container
        var first = harvest.Crates.First();
        first.Kg.ShouldBe(30m);
        first.GrossKg.ShouldBe(31.2m);
        first.TareKg.ShouldBe(1.2m);
        first.ContainerName.ShouldBe("Tub");
        harvest.Crates.Last().TareKg.ShouldBeNull();

        // The farm changes the tub's empty weight; re-saving the old harvest with its saved tare keeps the same total.
        await types.Save(new ContainerTypeDto { Id = tub, Name = "Tub", NominalKg = 30, TareKg = 2m });
        input.Id = harvest.Id;
        input.Crates = harvest.Crates.Select(c => new CrateInput { Kg = c.GrossKg ?? c.Kg, ContainerTypeId = c.ContainerTypeId, TareKg = c.TareKg ?? 0 }).ToList();
        (await harvests.Update(input)).TotalKg.ShouldBe(80m);

        // A reading not above the empty weight is rejected.
        input.Crates = new() { new() { Kg = 1.5m, ContainerTypeId = tub } };
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Update(input));
    }

    [Fact]
    public async Task Removing_crates_cannot_drop_the_total_below_what_is_sold()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = TallySheet();
        var harvest = await harvests.Create(input);
        await Resolve<SaleAppService>().Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { BaseGramsLine(harvest.Id, 220.40m) },
        });

        input.Id = harvest.Id;
        input.Crates = input.Crates.Take(10).ToList(); // 300 kg < 503 kg sold
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Update(input));
    }

    [Fact]
    public async Task Base_abw_sale_matches_the_tally_sheet_and_prefills_the_customers_next_sale()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        var sales = Resolve<SaleAppService>();
        var sale = await sales.Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { BaseGramsLine(harvest.Id, 220.40m) },
        });

        sale.Total.ShouldBe(110861.20m);
        sale.Warnings.ShouldNotContain(w => w.Kind == "PriceFormula");
        var line = sale.Lines.Single();
        line.PriceMethod.ShouldBe(PriceMethod.BaseGrams);
        line.PriceAbwG.ShouldBe(12.08m); // taken from the harvest's sample

        var terms = await sales.GetCustomerPriceTerms(Customer);
        terms.ShouldNotBeNull();
        terms.BasePricePerKg.ShouldBe(210m);
        terms.BaseGrams.ShouldBe(10m);
        terms.StepPerG.ShouldBe(5m);
    }

    [Fact]
    public async Task An_overridden_price_warns_and_missing_terms_are_rejected()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        var harvestLine = harvest.Id;
        var sales = Resolve<SaleAppService>();

        var missing = BaseGramsLine(harvestLine, 220.40m);
        missing.StepPerG = null;
        await Should.ThrowAsync<UserFriendlyException>(() => sales.Create(new SaveSaleInput { CustomerId = Customer, SaleDate = Today, Lines = new() { missing } }));

        var overridden = await sales.Create(new SaveSaleInput { CustomerId = Customer, SaleDate = Today, Lines = new() { BaseGramsLine(harvestLine, 225m) } });
        overridden.Warnings.ShouldContain(w => w.Kind == "PriceFormula");
        overridden.Lines.Single().PricePerKg.ShouldBe(225m); // saved as agreed
        overridden.Total.ShouldBe(113175m);
    }

    [Fact]
    public async Task Fixed_price_lines_drop_any_base_terms()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        var line = BaseGramsLine(harvest.Id, 220m);
        line.PriceMethod = PriceMethod.Fixed;
        var sale = await Resolve<SaleAppService>().Create(new SaveSaleInput { CustomerId = Customer, SaleDate = Today, Lines = new() { line } });
        var saved = sale.Lines.Single();
        saved.PriceMethod.ShouldBe(PriceMethod.Fixed);
        saved.BasePricePerKg.ShouldBeNull();
        (await Resolve<SaleAppService>().GetCustomerPriceTerms(Customer)).ShouldBeNull();
    }

    // ---------------------------------------------------------------- DEC-81: customer on the harvest, tally sheet entry
    private SaveTallySheetInput SheetWithSale() => new()
    {
        Harvest = WithCustomer(TallySheet()),
        Sale = new TallySaleInput
        {
            PricePerKg = 220.40m, PriceMethod = PriceMethod.BaseGrams, BasePricePerKg = 210, BaseGrams = 10, StepPerG = 5, PaymentTerms = "Cash on harvest",
        },
    };

    private SaveHarvestInput WithCustomer(SaveHarvestInput input)
    {
        input.CustomerId = Customer;
        return input;
    }

    [Fact]
    public async Task A_harvest_keeps_its_customer()
    {
        var harvest = await Resolve<HarvestAppService>().Create(WithCustomer(TallySheet()));
        harvest.CustomerId.ShouldBe(Customer);
        harvest.CustomerName.ShouldStartWith("GenSan");
    }

    [Fact]
    public async Task Tally_sheet_saves_the_harvest_and_its_sale_together()
    {
        var result = await Resolve<TallySheetAppService>().Save(SheetWithSale());
        result.Harvest.TotalKg.ShouldBe(503m);
        result.Harvest.SoldKg.ShouldBe(503m);
        result.Harvest.UnaccountedKg.ShouldBe(0m);
        result.Sale.CustomerId.ShouldBe(Customer);
        result.Sale.Total.ShouldBe(110861.20m);
        result.Sale.DispatchReceiptNo.ShouldNotBeNullOrEmpty();
        result.Sale.Lines.Single().PriceAbwG.ShouldBe(12.08m);
        result.Warnings.ShouldNotContain(w => w.Kind == "PriceFormula");
    }

    /// <summary>DEC-133: a tally sheet saved again after a lost connection returns the same harvest and sale.</summary>
    [Fact]
    public async Task A_retried_tally_sheet_returns_the_same_harvest_and_sale()
    {
        var sheet = SheetWithSale();
        sheet.Harvest.ClientRequestId = Guid.NewGuid();
        var first = await Resolve<TallySheetAppService>().Save(sheet);
        var harvests = Q(c => c.Harvests.IgnoreQueryFilters().Count());
        var sales = Q(c => c.Sales.IgnoreQueryFilters().Count());

        var again = await Resolve<TallySheetAppService>().Save(sheet);
        again.Harvest.Id.ShouldBe(first.Harvest.Id);
        again.Sale.Id.ShouldBe(first.Sale.Id);
        again.Sale.DispatchReceiptNo.ShouldBe(first.Sale.DispatchReceiptNo);
        Q(c => c.Harvests.IgnoreQueryFilters().Count()).ShouldBe(harvests);
        Q(c => c.Sales.IgnoreQueryFilters().Count()).ShouldBe(sales);
    }

    /// <summary>DEC-85: recording a sale on the harvest form or on the Sales form gives the same price and amount.</summary>
    [Fact]
    public async Task The_harvest_form_and_the_sales_form_price_the_same_terms_the_same()
    {
        var together = await Resolve<TallySheetAppService>().Save(SheetWithSale());

        var later = TallySheet();
        later.HarvestedAt = DateTime.UtcNow.AddHours(-1);
        var harvest = await Resolve<HarvestAppService>().Create(later);
        var separate = await Resolve<SaleAppService>().Create(new SaveSaleInput
        {
            CustomerId = Customer, SaleDate = Today, Lines = new() { BaseGramsLine(harvest.Id, 220.40m) },
        });

        var onHarvestForm = together.Sale.Lines.Single();
        var onSalesForm = separate.Lines.Single();
        onSalesForm.PricePerKg.ShouldBe(onHarvestForm.PricePerKg);
        onSalesForm.PriceAbwG.ShouldBe(onHarvestForm.PriceAbwG);
        separate.Total.ShouldBe(together.Sale.Total);
    }

    [Fact]
    public async Task Tally_sheet_checks_the_sale_before_saving_the_harvest()
    {
        var before = Q(c => c.Harvests.IgnoreQueryFilters().Count());
        var sheets = Resolve<TallySheetAppService>();

        var noTerms = SheetWithSale();
        noTerms.Sale.StepPerG = null;
        await Should.ThrowAsync<UserFriendlyException>(() => sheets.Save(noTerms));

        var noCustomer = SheetWithSale();
        noCustomer.Harvest.CustomerId = null;
        await Should.ThrowAsync<UserFriendlyException>(() => sheets.Save(noCustomer));

        // DEC-191: the harvest and its one sale line are saved together.
        var saved = await sheets.Save(SheetWithSale());
        saved.Sale.Lines.Single().HarvestId.ShouldBe(saved.Harvest.Id);
        Q(c => c.Harvests.IgnoreQueryFilters().Count()).ShouldBe(before + 1);
    }

    [Fact]
    public async Task A_customers_last_harvest_and_sale_suggest_the_next_one()
    {
        var tub = await Resolve<ContainerTypeAppService>().Save(new ContainerTypeDto { Name = "Tub 30 kg – GenSan", NominalKg = 30 });
        var sheet = SheetWithSale();
        sheet.Harvest.Crates = Enumerable.Repeat(30m, 16).Append(23m).Select(kg => new CrateInput { Kg = kg, ContainerTypeId = tub }).ToList();
        await Resolve<TallySheetAppService>().Save(sheet);

        var defaults = await Resolve<TallySheetAppService>().GetCustomerDefaults(Customer);
        defaults.ContainerTypeId.ShouldBe(tub);
        defaults.PaymentTerms.ShouldBe("Cash on harvest");
        (await Resolve<TallySheetAppService>().GetCustomerOptions()).ShouldContain(b => b.Id == Customer);
    }

    // ---------------------------------------------------------------- DEC-82: count and table pricing, crates, print
    // ---- Crates dispatched per sale (DEC-86)

    private static List<SaleCrateInput> Crates(Guid harvestId, int from, int to) =>
        Enumerable.Range(from, to - from + 1).Select(n => new SaleCrateInput { HarvestId = harvestId, CrateNo = n }).ToList();

    private SaveSaleInput SaleOf(Guid harvestId, decimal kg, List<SaleCrateInput> crates) => new()
    {
        CustomerId = Customer, SaleDate = Today, Lines = new() { Line(harvestId, kg, 200, PriceMethod.Fixed) }, Crates = crates,
    };

    [Fact]
    public async Task Each_sale_lists_its_own_crates_and_a_crate_goes_on_one_sale_only()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet()); // 16 crates of 30 kg and one of 23 kg
        var harvestLine = harvest.Id;
        var sales = Resolve<SaleAppService>();

        var first = await sales.Create(SaleOf(harvestLine, 300, Crates(harvest.Id, 1, 10)));
        first.Crates.Select(c => c.CrateNo).ShouldBe(Enumerable.Range(1, 10));
        first.Crates.Sum(c => c.Kg).ShouldBe(300m);
        first.Crates.ShouldAllBe(c => c.LotCode == harvest.LotCode);
        first.Warnings.ShouldNotContain(w => w.Kind == "CrateTally");

        // Crate 10 is already on the first receipt.
        await Should.ThrowAsync<UserFriendlyException>(() => sales.Create(SaleOf(harvestLine, 203, Crates(harvest.Id, 10, 17))));

        var second = await sales.Create(SaleOf(harvestLine, 203, Crates(harvest.Id, 11, 17)));
        second.Crates.Count.ShouldBe(7);
        second.Crates.Sum(c => c.Kg).ShouldBe(203m);

        var saved = await Resolve<HarvestAppService>().Get(harvest.Id);
        saved.Crates.Count(c => c.SaleId == first.Id).ShouldBe(10);
        saved.Crates.Count(c => c.SaleId == second.Id).ShouldBe(7);
    }

    [Fact]
    public async Task Crates_that_do_not_add_up_to_the_kg_sold_warn_but_save()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        var sale = await Resolve<SaleAppService>().Create(SaleOf(harvest.Id, 295, Crates(harvest.Id, 1, 10)));
        sale.Crates.Count.ShouldBe(10);
        sale.Warnings.ShouldContain(w => w.Kind == "CrateTally");
    }

    [Fact]
    public async Task A_sale_without_crates_saves_as_before_and_editing_it_keeps_its_crates()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        var harvestLine = harvest.Id;
        var sales = Resolve<SaleAppService>();

        var plain = await sales.Create(SaleOf(harvestLine, 100, null));
        plain.Crates.ShouldBeEmpty();
        plain.Warnings.ShouldNotContain(w => w.Kind == "CrateTally");

        var withCrates = await sales.Create(SaleOf(harvestLine, 60, Crates(harvest.Id, 1, 2)));
        var edit = SaleOf(harvestLine, 60, null); // no crate list: the crates stay as they are
        edit.Id = withCrates.Id;
        (await sales.Update(edit)).Crates.Count.ShouldBe(2);

        edit.Crates = new(); // an empty list takes them all off
        (await sales.Update(edit)).Crates.ShouldBeEmpty();
    }

    [Fact]
    public async Task Voiding_a_sale_frees_its_crates()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        var harvestLine = harvest.Id;
        var sales = Resolve<SaleAppService>();
        var sale = await sales.Create(SaleOf(harvestLine, 300, Crates(harvest.Id, 1, 10)));

        LoginAsPilotOwner();
        await sales.Void(new VoidSaleInput { Id = sale.Id, Reason = "Customer cancelled" });
        (await Resolve<HarvestAppService>().Get(harvest.Id)).Crates.ShouldAllBe(c => c.SaleId == null);

        var again = await sales.Create(SaleOf(harvestLine, 300, Crates(harvest.Id, 1, 10)));
        again.Crates.Count.ShouldBe(10);
    }

    [Fact]
    public async Task A_dispatched_crate_cannot_be_re_weighed_or_removed_from_the_harvest()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = TallySheet();
        var harvest = await harvests.Create(input);
        // The last two crates (30 kg and 23 kg) go on a sale.
        var sale = await Resolve<SaleAppService>().Create(SaleOf(harvest.Id, 53, Crates(harvest.Id, 16, 17)));

        input.Id = harvest.Id;
        var crates = input.Crates;
        input.Crates = crates.Select((c, i) => new CrateInput { Kg = i == 16 ? 24 : c.Kg }).ToList(); // crate 17 re-weighed
        input.TotalKg = 504; // 16 × 30 kg + the re-weighed 24 kg crate
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Update(input));

        input.Crates = crates.Skip(1).ToList(); // crate 1 removed: crate 16 would become the 23 kg one and crate 17 would be gone
        input.TotalKg = 503;
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Update(input));

        // Saving the harvest with its tally unchanged keeps the crates on the sale.
        input.Crates = crates;
        (await harvests.Update(input)).Crates.Count(c => c.SaleId == sale.Id).ShouldBe(2);
    }

    [Fact]
    public async Task A_harvest_saved_with_its_sale_puts_every_crate_on_that_sale()
    {
        var result = await Resolve<TallySheetAppService>().Save(SheetWithSale());
        result.Sale.Crates.Count.ShouldBe(17);
        result.Sale.Crates.Sum(c => c.Kg).ShouldBe(503m);
        result.Harvest.Crates.ShouldAllBe(c => c.SaleId == result.Sale.Id);
        result.Warnings.ShouldNotContain(w => w.Kind == "CrateTally");
    }

    // ---- List filters and sorting (DEC-85 step 5)

    [Fact]
    public async Task The_harvest_list_filters_by_sale_status_customer_and_date()
    {
        var harvests = Resolve<HarvestAppService>();
        var unsold = await harvests.Create(TallySheet());
        var later = TallySheet();
        later.HarvestedAt = DateTime.UtcNow.AddHours(-1);
        var partly = await harvests.Create(later);
        await Resolve<SaleAppService>().Create(SaleOf(partly.Id, 300, null));

        var byStatus = await harvests.GetList(new GetHarvestsInput { SaleStatus = HarvestSaleStatus.PartlySold, MaxResultCount = 100 });
        byStatus.Items.ShouldContain(h => h.Id == partly.Id);
        byStatus.Items.ShouldAllBe(h => h.SaleStatus == HarvestSaleStatus.PartlySold);

        var counts = await harvests.GetSaleStatusCounts(new GetHarvestsInput());
        counts.Single(c => c.Status == (int)HarvestSaleStatus.PartlySold).Count.ShouldBeGreaterThanOrEqualTo(1);
        counts.Single(c => c.Status == HarvestAppService.UnaccountedCountStatus).Count.ShouldBeGreaterThanOrEqualTo(2);

        // The customer filter finds a harvest by a sale to that customer; the unsold harvest names no customer.
        var forCustomer = await harvests.GetList(new GetHarvestsInput { CustomerId = Customer, MaxResultCount = 100 });
        forCustomer.Items.ShouldContain(h => h.Id == partly.Id);
        forCustomer.Items.ShouldNotContain(h => h.Id == unsold.Id);

        (await harvests.GetList(new GetHarvestsInput { From = Today.AddDays(1), MaxResultCount = 100 })).Items.ShouldBeEmpty();
        var byBalance = await harvests.GetList(new GetHarvestsInput { To = Today, UnaccountedOnly = true, Sorting = "unaccountedKg desc", MaxResultCount = 100 });
        byBalance.Items.ShouldContain(h => h.Id == unsold.Id);
        byBalance.Items.Select(h => h.UnaccountedKg).ShouldBeInOrder(SortDirection.Descending);
    }

    [Fact]
    public async Task The_sales_list_sorts_by_kg_and_counts_overdue_sales()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        var harvestLine = harvest.Id;
        var sales = Resolve<SaleAppService>();
        var small = await sales.Create(SaleOf(harvestLine, 30, null));
        var big = await sales.Create(SaleOf(harvestLine, 200, null));

        var ids = (await sales.GetAll(new GetSalesInput { From = Today, Sorting = "totalKg desc", MaxResultCount = 100 })).Items.Select(s => s.Id).ToList();
        ids.IndexOf(big.Id).ShouldBeLessThan(ids.IndexOf(small.Id));

        (await sales.GetPaymentStatusCounts(new GetSalesInput { OverdueOnly = true })).ShouldContain(c => c.Status == SaleAppService.OverdueCountStatus);
    }

    private static SaleLineInput Line(Guid harvestId, decimal kg, decimal price, PriceMethod method) =>
        new() { HarvestId = harvestId, Kg = kg, PricePerKg = price, PriceMethod = method };

    [Fact]
    public async Task Crate_tally_sets_the_harvest_total_and_crate_count()
    {
        var input = TallySheet();
        input.Crates = new()
        {
            new() { Kg = 30 },
            new() { Kg = 30 },
            new() { Kg = 25 },
            new() { Kg = 20 },
        };
        var harvest = await Resolve<HarvestAppService>().Create(input);

        harvest.TotalKg.ShouldBe(105m);
        harvest.Boxes.ShouldBe(4);
        harvest.UnaccountedKg.ShouldBe(105m);
    }

    [Fact]
    public async Task Tally_sheet_sells_the_harvest_at_a_fixed_price()
    {
        var sheet = SheetWithSale();
        sheet.Harvest.Crates = new()
        {
            new() { Kg = 30 },
            new() { Kg = 20 },
        };
        sheet.Sale = new TallySaleInput { PriceMethod = PriceMethod.Fixed, PricePerKg = 200m };
        var result = await Resolve<TallySheetAppService>().Save(sheet);

        result.Sale.Lines.Single().Kg.ShouldBe(50m);
        result.Sale.Lines.Single().PricePerKg.ShouldBe(200m);
        result.Sale.Total.ShouldBe(10000m);
        result.Warnings.ShouldNotContain(w => w.Kind == "PriceFormula");
    }

    [Fact]
    public async Task Printable_tally_sheet_has_the_crates_and_the_sale()
    {
        var result = await Resolve<TallySheetAppService>().Save(SheetWithSale());
        var print = await Resolve<TallySheetAppService>().GetPrint(result.Harvest.Id);

        print.Harvest.Crates.Count.ShouldBe(17);
        print.CustomerName.ShouldStartWith("GenSan");
        print.ShowsSales.ShouldBeTrue();
        print.Sales.Single().Amount.ShouldBe(110861.20m);
        print.Sales.Single().DispatchReceiptNo.ShouldBe(result.Sale.DispatchReceiptNo);
        print.FarmName.ShouldNotBeNullOrEmpty();
    }

    [Fact]
    public async Task Editing_a_harvest_preserves_not_sold_history_and_new_disposals_reduce_what_is_left()
    {
        var harvests = Resolve<HarvestAppService>();
        var input = new SaveHarvestInput
        {
            BatchId = BatchId(CurrentBatch), HarvestedAt = DateTime.UtcNow.AddHours(-2), HarvestType = HarvestType.Partial, TotalKg = 100, AbwSampleWeightG = 900, AbwSamplePieces = 100,
            Disposals = new() { new() { Kg = 10, Reason = DisposalReason.StaffOrHomeUse } },
        };
        var harvest = await harvests.Create(input);

        // Editing the weighing details cannot rewrite a recorded disposition.
        input.Id = harvest.Id;
        input.Disposals = new();
        var edited = await harvests.Update(input);
        edited.UnaccountedKg.ShouldBe(90m);
        edited.Disposals.Count.ShouldBe(1);
        edited.Disposals.Single().Kg.ShouldBe(10m);

        // A later outcome is appended as a new, separately auditable entry.
        var again = await harvests.RecordDisposal(new RecordDisposalInput
        {
            HarvestId = harvest.Id, Kg = 5, Reason = DisposalReason.GivenAway,
        });
        again.Disposals.Count.ShouldBe(2);
        again.Disposals.Sum(d => d.Kg).ShouldBe(15m);
        again.UnaccountedKg.ShouldBe(85m);
    }

    [Fact]
    public async Task Editing_a_sale_replaces_its_lines()
    {
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        var sales = Resolve<SaleAppService>();
        var input = new SaveSaleInput { CustomerId = Customer, SaleDate = Today, Lines = new() { Line(harvest.Id, 300, 220, PriceMethod.Fixed) } };
        var sale = await sales.Create(input);

        input.Id = sale.Id;
        input.Lines = new() { Line(harvest.Id, 250, 230, PriceMethod.Fixed) };
        var edited = await sales.Update(input);
        edited.Lines.Single().Kg.ShouldBe(250m);
        edited.Total.ShouldBe(57500m);
        edited.DispatchReceiptNo.ShouldBe(sale.DispatchReceiptNo);
    }

    // ---------------------------------------------------------------- DEC-83: harvest lot code YY-A-LL-FF-PP-HH
    private void SetAddress(string province, string city, string barangay) => UsingDbContext(null, c =>
    {
        var p = c.FarmProfiles.IgnoreQueryFilters().Single(x => x.Id == GetTenantId(PilotFarm));
        (p.Province, p.CityMunicipality, p.AddressLine2) = (province, city, barangay);
        c.SaveChanges();
    });

    private static string Yy => (DateTime.UtcNow.Year % 100).ToString("00");

    [Fact]
    public void Lot_places_and_format()
    {
        LotPlaces.Resolve("South Cotabato", "General Santos City", "Tambler", out _).ShouldBe((0, 24));
        LotPlaces.Resolve("Sarangani", "Maasim", "Tinoto", out _).ShouldBe((1, 4));
        LotPlaces.Resolve("South Cotabato", "General Santos City", "", out var noBarangay).ShouldBeNull();
        noBarangay.ShouldContain("barangay");
        LotPlaces.Resolve("Davao del Sur", "Davao City", "Poblacion", out _).ShouldBeNull();
        HarvestLotCoder.Format(2026, 0, 24, 3, 7, 2).ShouldBe("26-0-24-03-07-02");
    }

    [Fact]
    public async Task Harvests_get_lot_codes_numbered_per_pond_and_year_that_never_change()
    {
        // The pilot farm is in Maasim, Sarangani: area 1, municipality 04; it is the first farm there (01).
        var harvests = Resolve<HarvestAppService>();
        var first = await harvests.Create(TallySheet());
        first.LotCode.ShouldMatch($@"^{Yy}-1-04-01-\d\d-01$");
        var second = await harvests.Create(TallySheet());
        second.LotCode.ShouldBe(first.LotCode[..^2] + "02"); // same pond, next harvest

        // Correcting the date or kg keeps the code: it may already be on crates and receipts.
        var edit = TallySheet();
        edit.Id = first.Id;
        edit.HarvestedAt = DateTime.UtcNow.AddHours(-5);
        (await harvests.Update(edit)).LotCode.ShouldBe(first.LotCode);

        // The farm's area, place and number are fixed once given: moving the address does not change new codes.
        SetAddress("South Cotabato", "General Santos City", "Tambler");
        (await harvests.Create(TallySheet())).LotCode.ShouldStartWith($"{Yy}-1-04-01-");

        // Found by lot code in the harvest list.
        (await harvests.GetList(new GetHarvestsInput { Search = first.LotCode, MaxResultCount = 10 })).Items.Single().Id.ShouldBe(first.Id);
    }

    [Fact]
    public async Task Without_a_usable_address_the_harvest_saves_and_gets_its_lot_code_later()
    {
        SetAddress("South Cotabato", "General Santos City", null);
        var harvests = Resolve<HarvestAppService>();
        var input = TallySheet();
        var harvest = await harvests.Create(input);
        harvest.LotCode.ShouldBeNull();
        harvest.Warnings.ShouldContain(w => w.Kind == "LotCode");

        SetAddress("South Cotabato", "General Santos City", "Tambler");
        input.Id = harvest.Id;
        (await harvests.Update(input)).LotCode.ShouldMatch($@"^{Yy}-0-24-01-\d\d-01$");
    }

    [Fact]
    public async Task The_lot_code_shows_on_the_sale_and_finds_it()
    {
        var result = await Resolve<TallySheetAppService>().Save(SheetWithSale());
        result.Sale.Lines.Single().LotCode.ShouldBe(result.Harvest.LotCode);
        var page = await Resolve<SaleAppService>().GetAll(new GetSalesInput { Search = result.Harvest.LotCode, MaxResultCount = 10 });
        page.Items.ShouldContain(s => s.Id == result.Sale.Id);
    }

    // ---- Boxes handed over (DEC-228)

    [Fact]
    public async Task Boxes_are_saved_in_groups_and_a_part_full_box_is_its_own_group()
    {
        var box = await Resolve<ContainerTypeAppService>().Save(new ContainerTypeDto { Name = "Box 10 kg", Kind = "Box", NominalKg = 10 });
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet()); // 503 kg
        var sales = Resolve<SaleAppService>();
        var input = SaleOf(harvest.Id, 503, null);
        input.Boxes = new() { new SaleBoxInput { ContainerTypeId = box, Count = 50, Kg = 500 }, new SaleBoxInput { ContainerTypeId = box, Count = 1, Kg = 3 } };

        var sale = await sales.Create(input);
        sale.Boxes.Select(b => (b.RowNo, b.ContainerName, b.Count, b.Kg)).ShouldBe(new[] { (1, "Box 10 kg", 50, 500m), (2, "Box 10 kg", 1, 3m) });
        sale.Warnings.ShouldNotContain(w => w.Kind == "BoxTally");
        (await sales.GetBoxOptions()).ShouldContain(o => o.Id == box && o.NominalKg == 10m);

        // Not sending the boxes keeps them; an empty list removes them.
        var edit = SaleOf(harvest.Id, 503, null);
        edit.Id = sale.Id;
        edit.RowVersion = sale.RowVersion;
        var kept = await sales.Update(edit);
        kept.Boxes.Count.ShouldBe(2);
        edit.RowVersion = kept.RowVersion;
        edit.Boxes = new();
        (await sales.Update(edit)).Boxes.ShouldBeEmpty();
    }

    [Fact]
    public async Task Boxes_that_do_not_hold_the_kg_sold_warn_but_save_and_a_box_needs_a_count()
    {
        var box = await Resolve<ContainerTypeAppService>().Save(new ContainerTypeDto { Name = "Box 10 kg", Kind = "Box", NominalKg = 10 });
        var harvest = await Resolve<HarvestAppService>().Create(TallySheet());
        var sales = Resolve<SaleAppService>();

        var none = SaleOf(harvest.Id, 100, null);
        none.Boxes = new() { new SaleBoxInput { ContainerTypeId = box, Count = 0, Kg = 100 } };
        await Should.ThrowAsync<UserFriendlyException>(() => sales.Create(none));

        var less = SaleOf(harvest.Id, 100, null);
        less.Boxes = new() { new SaleBoxInput { ContainerTypeId = box, Count = 9, Kg = 90 } };
        var sale = await sales.Create(less);
        sale.Boxes.Single().Kg.ShouldBe(90m);
        sale.Warnings.ShouldContain(w => w.Kind == "BoxTally" && w.Message.Contains("10 kg less"));
    }

    // ---- Crew, time ended and the delivery receipt no. (DEC-229)

    [Fact]
    public async Task A_harvest_keeps_its_crew_time_ended_and_delivery_receipt_no()
    {
        var harvests = Resolve<HarvestAppService>();
        var crew = await harvests.GetCrewOptions();
        crew.ShouldNotBeEmpty();
        var input = TallySheet();
        input.EndedAt = input.HarvestedAt.AddHours(1);
        input.DeliveryReceiptNo = " 5589 ";
        input.CrewUserIds = new() { crew[0].Id };

        var saved = await harvests.Create(input);
        saved.DeliveryReceiptNo.ShouldBe("5589");
        saved.EndedAtUtc.ShouldNotBeNull();
        saved.Crew.Single().Name.ShouldBe(crew[0].Name);

        // The pad's number is on one harvest only; a search finds it.
        var again = TallySheet();
        again.DeliveryReceiptNo = "5589";
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(again));
        (await harvests.GetList(new GetHarvestsInput { Search = "5589", MaxResultCount = 10 })).Items.ShouldContain(h => h.Id == saved.Id);
    }

    [Fact]
    public async Task The_time_ended_is_not_before_the_start_or_a_day_after_it()
    {
        var harvests = Resolve<HarvestAppService>();
        var before = TallySheet();
        before.EndedAt = before.HarvestedAt.AddMinutes(-1);
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(before));

        var late = TallySheet();
        late.HarvestedAt = DateTime.UtcNow.AddHours(-30);
        late.EndedAt = late.HarvestedAt.AddHours(25);
        await Should.ThrowAsync<UserFriendlyException>(() => harvests.Create(late));
    }
}
