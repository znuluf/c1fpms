using Abp.Authorization;
using Abp.UI;
using Capstone.Compliance;
using Capstone.Domain;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.ReferenceData;
using Shouldly;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>Step B: farm display settings, permit categories, recommendations and the number sequence.</summary>
public class ReferenceSetup_Tests : FpmsTestBase
{
    [Fact]
    public async Task Date_order_and_clock_settings_are_saved()
    {
        var settings = Resolve<FarmSettingsAppService>();
        var p = await settings.Get();
        p.DateOrder.ShouldBe(FarmDateOrder.MonthFirst);
        p.Use24HourTime.ShouldBeFalse();
        p.DateOrder = FarmDateOrder.DayFirst;
        p.Use24HourTime = true;
        await settings.Update(p);
        var saved = await Resolve<FarmSettingsAppService>().Get();
        saved.DateOrder.ShouldBe(FarmDateOrder.DayFirst);
        saved.Use24HourTime.ShouldBeTrue();
    }

    [Fact]
    public async Task Permit_categories_use_the_new_names()
    {
        var names = (await Resolve<ComplianceAppService>().GetCategories()).Select(c => c.Name).ToList();
        names.ShouldBe(FarmDefaults.DocumentCategories.Select(c => c.Name), ignoreOrder: true);
        names.ShouldContain("Water Rights (NWRB)");
    }

    [Fact]
    public void Recommendation_depends_on_the_side_of_the_range()
    {
        var p = new ParameterDefinition { OptimalMin = 5m, OptimalMax = 9m, LowRecommendation = "low", HighRecommendation = "high" };
        p.RecommendationFor(4.9m).ShouldBe("low");
        p.RecommendationFor(9.1m).ShouldBe("high");
        p.RecommendationFor(7m).ShouldBeNull();
    }

    [Fact]
    public async Task Seeded_parameters_have_recommendations()
    {
        var parameters = await Resolve<ReferenceDataAppService>().GetParameters();
        parameters.Single(x => x.Code == ParameterCodes.DO).LowRecommendation.ShouldNotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task A_parameter_required_at_stocking_cannot_be_removed_but_another_can()
    {
        LoginAsHostAdmin();
        var service = Resolve<SystemReferenceDataAppService>();
        var parameters = await service.GetParameters();
        UpdateParameterInput Removed(string code)
        {
            var p = parameters.Single(x => x.Code == code);
            return new UpdateParameterInput
            {
                Code = p.Code, Name = p.Name, UnitCode = p.UnitCode, PhysicalMin = p.PhysicalMin, PhysicalMax = p.PhysicalMax,
                OptimalMin = p.OptimalMin, OptimalMinExclusive = p.OptimalMinExclusive, OptimalMax = p.OptimalMax, OptimalMaxExclusive = p.OptimalMaxExclusive,
                GuidanceFrequency = p.GuidanceFrequency, LowRecommendation = p.LowRecommendation, HighRecommendation = p.HighRecommendation, IsActive = false,
            };
        }

        (await Should.ThrowAsync<UserFriendlyException>(() => service.UpdateParameter(Removed(ParameterCodes.DO)))).Message.ShouldContain("required at stocking");
        await service.UpdateParameter(Removed(ParameterCodes.Nitrate));
        (await service.GetParameters()).Single(x => x.Code == ParameterCodes.Nitrate).IsActive.ShouldBeFalse();
        (await service.GetParameters()).Single(x => x.Code == ParameterCodes.DO).IsActive.ShouldBeTrue();
    }

    [Fact]
    public async Task Number_sequence_counts_up_per_scope()
    {
        var generator = Resolve<INumberSequenceGenerator>();
        var values = await InUow(async () => new[]
        {
            await generator.NextAsync(NumberSequenceType.DispatchReceipt, "2026"),
            await generator.NextAsync(NumberSequenceType.DispatchReceipt, "2026"),
            await generator.NextAsync(NumberSequenceType.DispatchReceipt, "2027"),
            await generator.NextAsync(NumberSequenceType.CycleCode, "2026-11-SBH"),
        });
        values.ShouldBe(new[] { 1, 2, 1, 1 });
    }
}
