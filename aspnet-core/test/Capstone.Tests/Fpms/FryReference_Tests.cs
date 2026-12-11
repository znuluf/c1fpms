using Capstone.Domain;
using Capstone.Resources;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-265: a fry delivery's farm reference, from the hatchery's short code and the day the fry arrived.</summary>
public class FryReference_Tests : FpmsTestBase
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
    public void The_reference_is_the_hatchery_code_and_the_arrival_date()
    {
        FryReference.For("sna", new DateOnly(2026, 9, 13)).ShouldBe("SNA-260913");
        FryReference.For("SNA", new DateOnly(2026, 9, 13), 2).ShouldBe("SNA-260913-2");
    }

    [Fact]
    public async Task Fry_get_a_reference_when_they_arrive_and_a_second_that_day_is_numbered()
    {
        var service = Resolve<FryDeliveryAppService>();
        var first = await OrderAsync("REF-1");
        var second = await OrderAsync("REF-2");
        (await service.Get(first)).FarmReference.ShouldBeNull();

        await service.Receive(new ReceiveFryInput { DeliveryId = first, PlReceived = 300000 });
        await service.Receive(new ReceiveFryInput { DeliveryId = second, PlReceived = 299000 });

        var hatcheryId = HatcheryId(GetTenantId(PilotFarm));
        var code = UsingDbContext(GetTenantId(PilotFarm), ctx => ctx.HatcherySources.First(h => h.Id == hatcheryId).ShortCode);
        var root = FryReference.For(code, FarmToday());
        (await service.Get(first)).FarmReference.ShouldBe(root);
        (await service.Get(second)).FarmReference.ShouldBe(root + "-2");

        // The reference finds the delivery in the list's search, as the receipt number does.
        var found = await service.GetAll(new GetFryDeliveriesInput { Search = root + "-2", MaxResultCount = 10 });
        found.Items.Select(d => d.Id).ShouldContain(second);
        found.Items.Select(d => d.Id).ShouldNotContain(first);

        // Undoing the arrival clears it; receiving again gives the first free one back.
        await service.UndoLastStep(new UndoDeliveryStepInput { DeliveryId = first, Reason = "Marked received by mistake" });
        (await service.Get(first)).FarmReference.ShouldBeNull();
        await service.Receive(new ReceiveFryInput { DeliveryId = first, PlReceived = 300000 });
        (await service.Get(first)).FarmReference.ShouldBe(root);
    }
}
