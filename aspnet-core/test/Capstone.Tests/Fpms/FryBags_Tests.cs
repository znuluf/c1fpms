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

/// <summary>DEC-256: how the fry were counted on arrival: one total, or bags × PL per bag.</summary>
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

    [Fact]
    public async Task Bags_times_PL_per_bag_works_out_PL_counted_and_needs_both_numbers()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-1");
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 40 }));
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 1000, PlPerBag = 20000 }));
        await service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 40, PlPerBag = 7500, PlReceived = 1 });

        var d = await service.Get(id);
        d.PlReceived.ShouldBe(300000); // the server works it out; the typed number is ignored
        d.CountMethod.ShouldBe(FryCountMethod.PerBag);
        d.BagCount.ShouldBe(40);
        d.PlPerBag.ShouldBe(7500);
    }

    [Fact]
    public async Task A_total_count_keeps_the_bags_for_the_record()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-2");
        await service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.Total, PlReceived = 301250, BagCount = 40, PlPerBag = 7500 });

        var d = await service.Get(id);
        d.PlReceived.ShouldBe(301250);
        d.CountMethod.ShouldBe(FryCountMethod.Total);
        d.BagCount.ShouldBe(40);
    }

    [Fact]
    public async Task Editing_can_switch_to_a_total_and_undoing_receipt_clears_the_bags()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-3");
        await service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 2, PlPerBag = 7500 });

        var d = await service.Get(id);
        d.PlReceived.ShouldBe(15000);
        await service.Update(new FryDeliveryEditDto
        {
            Id = id, HatcheryId = d.HatcheryId, FryReceiptNo = d.FryReceiptNo, DeliveryDate = d.DeliveryDate, PlAgeDays = d.PlAgeDays, PlOrdered = d.PlOrdered,
            RowVersion = d.RowVersion, PlReceived = 15200, CountMethod = FryCountMethod.Total, BagCount = 2,
        });
        d = await service.Get(id);
        d.PlReceived.ShouldBe(15200);
        d.CountMethod.ShouldBe(FryCountMethod.Total);
        d.PlPerBag.ShouldBeNull();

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

    private static List<FryBagInput> Bags(params long[] counts) => counts.Select((c, i) => new FryBagInput { BagNo = i + 1, PlCount = c }).ToList();

    [Fact]
    public async Task Bag_by_bag_counts_add_up_to_PL_counted()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-4");
        await service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 3, PlPerBag = 7500, Bags = Bags(7500, 7620, 7480), PlReceived = 1 });

        var d = await service.Get(id);
        d.PlReceived.ShouldBe(22600); // the sum of the bags, not 3 × 7,500 or the typed number
        d.BagCount.ShouldBe(3);
        d.Bags.Select(b => b.BagNo).ShouldBe(new[] { 1, 2, 3 });
        d.Bags.Select(b => b.PlCount).ShouldBe(new long[] { 7500, 7620, 7480 });

        // Undoing Received clears the bags too.
        await service.UndoLastStep(new UndoDeliveryStepInput { DeliveryId = id, Reason = "Marked received by mistake" });
        (await service.Get(id)).Bags.ShouldBeEmpty();
    }

    [Fact]
    public async Task Bags_must_match_the_bags_received_and_be_numbered_from_one()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-5");
        // Fewer bags with a count than were received.
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 4, Bags = Bags(7500, 7500, 7500) }));
        // A gap in the numbers.
        var gap = new List<FryBagInput> { new() { BagNo = 1, PlCount = 7500 }, new() { BagNo = 3, PlCount = 7500 } };
        await Should.ThrowAsync<UserFriendlyException>(() => service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 2, Bags = gap }));
        (await service.Get(id)).Status.ShouldBe(FryDeliveryStatus.Ordered);
    }

    [Fact]
    public async Task Switching_an_edit_to_a_total_drops_the_bags()
    {
        var service = Resolve<FryDeliveryAppService>();
        var id = await OrderAsync("HL-BAG-6");
        await service.Receive(new ReceiveFryInput { DeliveryId = id, CountMethod = FryCountMethod.PerBag, BagCount = 2, PlPerBag = 7500, Bags = Bags(7500, 7400) });
        var d = await service.Get(id);
        await service.Update(new FryDeliveryEditDto
        {
            Id = id, HatcheryId = d.HatcheryId, FryReceiptNo = d.FryReceiptNo, DeliveryDate = d.DeliveryDate, PlAgeDays = d.PlAgeDays, PlOrdered = d.PlOrdered,
            RowVersion = d.RowVersion, PlReceived = 15000, CountMethod = FryCountMethod.Total, BagCount = 2,
        });
        d = await service.Get(id);
        d.PlReceived.ShouldBe(15000);
        d.Bags.ShouldBeEmpty();
    }
}
