using Abp.UI;
using Capstone.Domain;
using Capstone.Resources;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-256: how the fry were counted on arrival: one total, bags × PL per bag, or a bag tally (every bag or a sample).</summary>
public class FryBags_Tests : FpmsTestBase
{
    private static DateOnly FarmToday() => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));

    private async Task<Guid> OrderAsync(string receiptNo)
    {
        var service = Resolve<FryDeliveryAppService>();
        return (await service.Create(new FryDeliveryEditDto
        {
            HatcheryId = HatcheryId(GetTenantId(PilotFarm)), FryReceiptNo = receiptNo, DeliveryDate = FarmToday().AddDays(3), PlAgeDays = 12, PlOrdered = 300000,
        })).Id;
    }

    private static List<FryBagInput> Bags(params long[] counts) => counts.Select((c, i) => new FryBagInput { BagNo = i + 1, PlCount = c }).ToList();

    [Fact]
    public async Task Every_bag_counted_adds_up_to_PL_counted()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-1");
        await service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.Tally, Bags = Bags(7500, 7600, 7450), PlReceived = 1 });

        var d = await service.Get(id);
        d.PlReceived.ShouldBe(22550); // the server works it out; the typed number is ignored
        d.CountMethod.ShouldBe(FryCountMethod.Tally);
        d.BagCount.ShouldBe(3);
        d.Bags.Select(b => b.PlCount).ShouldBe(new long[] { 7500, 7600, 7450 });
    }

    [Fact]
    public async Task A_sample_of_bags_is_averaged_over_the_bags_received()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-2");
        await service.Receive(new ReceiveFryInput
        {
            DeliveryId = id, CountMethod = FryCountMethod.Tally, BagCount = 40,
            Bags = new List<FryBagInput> { new() { BagNo = 3, PlCount = 7500 }, new() { BagNo = 17, PlCount = 7600 }, new() { BagNo = 31, PlCount = 7450 } },
        });

        var d = await service.Get(id);
        d.PlReceived.ShouldBe(300667); // 22,550 / 3 × 40 = 300,666.7
        d.BagCount.ShouldBe(40);
        d.Bags.Count.ShouldBe(3);
    }

    [Fact]
    public async Task Bags_times_PL_per_bag_needs_both_numbers()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-3");
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 40 }));
        await service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 40, PlPerBag = 7500 });

        var d = await service.Get(id);
        d.PlReceived.ShouldBe(300000);
        d.PlPerBag.ShouldBe(7500);
        d.Bags.ShouldBeEmpty();
    }

    [Fact]
    public async Task A_tally_refuses_repeated_bag_numbers_and_bags_above_the_bags_received()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-4");
        var repeated = new List<FryBagInput> { new() { BagNo = 1, PlCount = 7500 }, new() { BagNo = 1, PlCount = 7600 } };
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.Tally, Bags = repeated }));
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.Tally, BagCount = 2, Bags = Bags(7500, 7600, 7450) }));
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.Tally, Bags = new List<FryBagInput>() }));
        (await service.Get(id)).Status.ShouldBe(FryDeliveryStatus.Ordered);
    }

    [Fact]
    public async Task Editing_can_switch_to_a_total_and_undoing_receipt_clears_the_bags()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-5");
        await service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.Tally, Bags = Bags(7500, 7600) });

        var d = await service.Get(id);
        await service.Update(new FryDeliveryEditDto
        {
            Id = id, HatcheryId = d.HatcheryId, FryReceiptNo = d.FryReceiptNo, DeliveryDate = d.DeliveryDate, PlAgeDays = d.PlAgeDays, PlOrdered = d.PlOrdered,
            RowVersion = d.RowVersion, PlReceived = 15000, CountMethod = FryCountMethod.Total, BagCount = 2,
        });
        d = await service.Get(id);
        d.PlReceived.ShouldBe(15000);
        d.CountMethod.ShouldBe(FryCountMethod.Total);
        d.BagCount.ShouldBe(2);
        d.Bags.ShouldBeEmpty();

        // An edit from a form without the bag fields leaves them as they were.
        await service.Update(new FryDeliveryEditDto
        {
            Id = id, HatcheryId = d.HatcheryId, FryReceiptNo = d.FryReceiptNo, DeliveryDate = d.DeliveryDate, PlAgeDays = d.PlAgeDays, PlOrdered = d.PlOrdered,
            RowVersion = d.RowVersion, PlReceived = 15100,
        });
        (await service.Get(id)).BagCount.ShouldBe(2);

        await service.UndoLastStep(new UndoDeliveryStepInput { DeliveryId = id, Reason = "Marked received by mistake" });
        d = await service.Get(id);
        d.PlReceived.ShouldBeNull();
        d.BagCount.ShouldBeNull();
        d.CountMethod.ShouldBe(FryCountMethod.Total);
    }
}
