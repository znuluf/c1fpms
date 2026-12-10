using Abp.Runtime.Validation;
using Capstone.Domain;
using Capstone.Resources;
using Shouldly;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-223: a customer has an optional email address, checked and stored trimmed.</summary>
public class CustomerEmail_Tests : FpmsTestBase
{
    [Fact]
    public async Task An_email_is_saved_trimmed_and_returned()
    {
        var customers = Resolve<CustomerAppService>();
        var id = await customers.Save(new CustomerDto { CustomerType = CustomerType.Company, Name = "Glan Fresh Seafoods", Email = "  orders@glanfresh.example.com ", IsActive = true });

        (await customers.Get(id)).Email.ShouldBe("orders@glanfresh.example.com");
        (await customers.GetAll()).Single(c => c.Id == id).Email.ShouldBe("orders@glanfresh.example.com");
    }

    [Fact]
    public async Task A_blank_email_is_stored_as_none()
    {
        var customers = Resolve<CustomerAppService>();
        var id = await customers.Save(new CustomerDto { CustomerType = CustomerType.Company, Name = "Maasim Traders", Email = "   ", IsActive = true });

        (await customers.Get(id)).Email.ShouldBeNull();
    }

    [Fact]
    public async Task An_invalid_email_is_refused()
    {
        var customers = Resolve<CustomerAppService>();
        await Should.ThrowAsync<AbpValidationException>(() => customers.Save(new CustomerDto { CustomerType = CustomerType.Company, Name = "Kiamba Buyers", Email = "not-an-email", IsActive = true }));
    }
}
