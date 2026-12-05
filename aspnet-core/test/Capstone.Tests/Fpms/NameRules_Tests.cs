using Abp.UI;
using Capstone.Common;
using Capstone.Domain;
using Capstone.Inventory;
using Capstone.Resources;
using Shouldly;
using System.Collections.Generic;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-207: setup names are tidied, a removed one cannot be added again, and item types are not entered twice.</summary>
public class NameRules_Tests : FpmsTestBase
{
    [Fact]
    public void Names_are_trimmed_and_inner_spaces_made_one()
    {
        NameText.Tidy("  Agricultural   lime ").ShouldBe("Agricultural lime");
        NameText.Tidy(null).ShouldBe(string.Empty);
    }

    [Fact]
    public async Task A_removed_customer_is_restored_not_added_again()
    {
        var customers = Resolve<CustomerAppService>();
        var id = await customers.Save(new CustomerDto { CustomerType = CustomerType.Company, Name = "Sarangani  Bay Traders", IsActive = true });
        (await customers.Get(id)).Name.ShouldBe("Sarangani Bay Traders");

        // Same name with other spacing is the same customer.
        (await Should.ThrowAsync<UserFriendlyException>(() => customers.Save(new CustomerDto { CustomerType = CustomerType.Company, Name = " Sarangani Bay   Traders", IsActive = true })))
            .Message.ShouldContain("already exists");

        await customers.SetActive(new SetActiveInput { Id = id, IsActive = false });
        (await Should.ThrowAsync<UserFriendlyException>(() => customers.Save(new CustomerDto { CustomerType = CustomerType.Company, Name = "Sarangani Bay Traders", IsActive = true })))
            .Message.ShouldContain("was removed earlier. Restore it");
    }

    [Fact]
    public async Task An_item_type_entered_twice_in_a_category_is_refused()
    {
        var inventory = Resolve<InventoryAppService>();
        (await Should.ThrowAsync<UserFriendlyException>(() => inventory.SaveItemTypes(new SaveItemTypesInput
        {
            Types = new List<InventoryItemTypeDto>
            {
                new() { Category = InventoryCategory.PondStock, Name = "Lime" },
                new() { Category = InventoryCategory.PondStock, Name = " lime " },
            },
        }))).Message.ShouldContain("twice");

        // The same name in the other category is a different type.
        await inventory.SaveItemTypes(new SaveItemTypesInput
        {
            Types = new List<InventoryItemTypeDto>
            {
                new() { Category = InventoryCategory.PondStock, Name = "Probiotic" },
                new() { Category = InventoryCategory.Feed, Name = "Probiotic" },
            },
        });
    }
}
