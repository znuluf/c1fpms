using Abp.UI;
using Capstone.Compliance;
using Capstone.Domain;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-215: printouts find the farm registration by the document type's role, and list the types marked "Show on printouts".</summary>
public class PrintedDocuments_Tests : FpmsTestBase
{
    private const string Registration = "BFAR Fishpond / Aquafarm Registration";
    private const string Gaqp = "BFAR Shrimp Grow-out Farm Certification (GAqP)";

    private static DateOnly FarmToday() => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));

    private void AddDocument(string presetName, string number, DateOnly? expiry)
    {
        var tenantId = GetTenantId(PilotFarm);
        UsingDbContext(null, c =>
        {
            var preset = c.DocumentPresets.IgnoreQueryFilters().Single(x => x.TenantId == tenantId && x.Name == presetName);
            c.ComplianceDocuments.Add(new ComplianceDocument
            {
                Id = Guid.NewGuid(), TenantId = tenantId, CategoryId = preset.CategoryId, PresetId = preset.Id, Title = preset.Name, DocumentNumber = number,
                IssueDate = FarmToday().AddYears(-1), ExpiryDate = expiry,
            });
        });
    }

    private Task<PrintedDocumentsResult> PrintedAsync() => InUow(() => Resolve<PrintedDocuments>().GetAsync(FarmToday()));

    [Fact]
    public async Task The_registration_prints_after_its_type_is_renamed_and_its_type_cannot_be_removed()
    {
        var compliance = Resolve<ComplianceAppService>();
        var types = (await compliance.GetCategories()).SelectMany(c => c.Presets).ToList();
        types.Count(p => p.IsFarmRegistration).ShouldBe(1);
        var registration = types.Single(p => p.IsFarmRegistration);
        registration.Name.ShouldBe(Registration);

        AddDocument(Registration, "BFAR-R12-FP-0107", FarmToday().AddYears(2));
        registration.Name = "BFAR farm registration";
        await compliance.SavePreset(registration);
        (await PrintedAsync()).RegistrationNo.ShouldBe("BFAR-R12-FP-0107");

        registration.IsActive = false;
        (await Should.ThrowAsync<UserFriendlyException>(() => compliance.SavePreset(registration))).Message.ShouldContain("cannot be removed");

        // Its category cannot be removed either; the registration never takes a "Show on printouts" tick.
        var category = (await compliance.GetCategories()).Single(c => c.Presets.Any(p => p.IsFarmRegistration));
        category.IsActive = false;
        await Should.ThrowAsync<UserFriendlyException>(() => compliance.SaveCategory(category));
        registration.IsActive = true;
        registration.ShowOnPrintouts = true;
        (await compliance.SavePreset(registration)).ShowOnPrintouts.ShouldBeFalse();
    }

    [Fact]
    public async Task A_type_marked_show_on_printouts_is_listed_only_while_its_record_is_current()
    {
        var compliance = Resolve<ComplianceAppService>();
        var gaqp = (await compliance.GetCategories()).SelectMany(c => c.Presets).Single(p => p.Name == Gaqp);
        AddDocument(Gaqp, "GAQP-OLD", FarmToday().AddDays(-1));
        (await PrintedAsync()).Others.ShouldBeEmpty();

        gaqp.ShowOnPrintouts = true;
        await compliance.SavePreset(gaqp);
        (await PrintedAsync()).Others.ShouldBeEmpty(); // the only record has expired

        AddDocument(Gaqp, "GAQP-0031", FarmToday().AddYears(3));
        var printed = (await PrintedAsync()).Others.Single();
        printed.Name.ShouldBe(Gaqp);
        printed.Number.ShouldBe("GAQP-0031");
    }
}
