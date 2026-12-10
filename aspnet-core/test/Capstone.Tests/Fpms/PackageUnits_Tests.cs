using Abp.UI;
using Capstone.Domain;
using Capstone.Inventory;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-225: package units are a farm list with no duplicates; an item keeps a unit that leaves the list.</summary>
public class PackageUnits_Tests : FpmsTestBase
{
    [Fact]
    public async Task A_farm_starts_with_the_ten_common_units()
    {
        var units = await Resolve<InventoryAppService>().GetPackageUnits();
        units.ShouldBe(new[] { "sack", "pack", "container", "bag", "pouch", "bottle", "jug", "bucket", "drum", "box" });
    }

    [Fact]
    public async Task Units_are_tidied_and_a_duplicate_is_refused()
    {
        var inventory = Resolve<InventoryAppService>();
        var saved = await inventory.SavePackageUnits(new SavePackageUnitsInput { Units = new List<string> { "  Sack ", "Seed   tray", "" } });
        saved.ShouldBe(new[] { "sack", "seed tray" });
        (await inventory.GetPackageUnits()).ShouldBe(new[] { "sack", "seed tray" });

        (await Should.ThrowAsync<UserFriendlyException>(() => inventory.SavePackageUnits(new SavePackageUnitsInput { Units = new List<string> { "bag", "Bag " } })))
            .Message.ShouldContain("twice");
        (await Should.ThrowAsync<UserFriendlyException>(() => inventory.SavePackageUnits(new SavePackageUnitsInput { Units = new List<string> { " " } })))
            .Message.ShouldContain("at least one");
    }

    [Fact]
    public async Task An_item_takes_a_unit_from_the_list_and_keeps_one_that_was_removed()
    {
        var inventory = Resolve<InventoryAppService>();
        await inventory.SavePackageUnits(new SavePackageUnitsInput { Units = new List<string> { "sack", "tray" } });

        (await Should.ThrowAsync<UserFriendlyException>(() => inventory.SaveItem(NewItem("Lime A", "tub"))))
            .Message.ShouldContain("not one of the farm's package units");

        var id = await inventory.SaveItem(NewItem("Lime B", "Tray"));
        (await inventory.GetItems()).Single(i => i.Id == id).PackLabel.ShouldBe("tray");

        // Tray leaves the list; the item keeps it and can still be saved with it.
        await inventory.SavePackageUnits(new SavePackageUnitsInput { Units = new List<string> { "sack" } });
        var again = NewItem("Lime B", "tray");
        again.Id = id;
        await inventory.SaveItem(again);
        (await inventory.GetItems()).Single(i => i.Id == id).PackLabel.ShouldBe("tray");
    }

    private static InventoryItemDto NewItem(string product, string packLabel) => new()
    {
        Id = Guid.Empty, Category = InventoryCategory.PondStock, Brand = "Local", ProductName = product, Unit = "kg", PackSize = 25m, PackLabel = packLabel, IsActive = true,
    };
}
