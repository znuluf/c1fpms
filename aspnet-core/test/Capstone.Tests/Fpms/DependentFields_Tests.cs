using Capstone.Inventory;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-226: a value that no longer applies after another field changes is not stored.</summary>
public class DependentFields_Tests : FpmsTestBase
{
    [Fact]
    public async Task A_feed_keeps_no_withdrawal_period_but_a_pond_stock_does()
    {
        var inventory = Resolve<InventoryAppService>();
        var feed = await inventory.SaveItem(Item(InventoryCategory.Feed, "Starter crumble", "sack"));
        var medicine = await inventory.SaveItem(Item(InventoryCategory.PondStock, "Oxytetracycline", "bottle"));

        var items = await inventory.GetItems();
        items.Single(i => i.Id == feed).DefaultWithdrawalDays.ShouldBeNull();
        items.Single(i => i.Id == medicine).DefaultWithdrawalDays.ShouldBe(21);
    }

    private static InventoryItemDto Item(InventoryCategory category, string product, string pack) => new()
    {
        Id = Guid.Empty, Category = category, Brand = "Test", ProductName = product, Unit = "kg", PackSize = 1m, PackLabel = pack, IsActive = true, DefaultWithdrawalDays = 21,
    };
}
