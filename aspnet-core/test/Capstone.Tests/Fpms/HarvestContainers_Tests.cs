using Abp.UI;
using Capstone.Harvests;
using Capstone.Production;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>
/// DEC-278: a harvest names the kind of container it was weighed in, and a tally that mixes kinds names each row. Only the
/// name is kept; the farm's list grows from what is typed on harvests and is tidied under Farm settings.
/// </summary>
public class HarvestContainers_Tests : FpmsTestBase
{
    private SaveHarvestInput Harvest(string container, params (decimal Kg, string Name)[] rows) => new()
    {
        BatchId = BatchId(CurrentBatch), HarvestedAt = DateTime.UtcNow.AddHours(-2), HarvestType = HarvestType.Partial, TotalKg = 1,
        AbwSampleWeightG = 5002, AbwSamplePieces = 414, ContainerName = container,
        Crates = rows.Select(r => new CrateInput { Kg = r.Kg, ContainerName = r.Name }).ToList(),
    };

    [Fact]
    public async Task A_farm_starts_with_four_common_containers()
    {
        (await Resolve<HarvestAppService>().GetContainerNames()).ShouldBe(new[] { "Banyera", "Crate", "Tub", "Styro box" });
    }

    [Fact]
    public async Task Every_row_takes_the_harvests_container_spelled_as_on_the_list()
    {
        var harvests = Resolve<HarvestAppService>();
        var saved = await harvests.Create(Harvest("  tub ", (30m, null), (30m, ""), (23m, null)));

        saved.ContainerName.ShouldBe("Tub");
        saved.Crates.ShouldAllBe(c => c.ContainerName == "Tub");
        (await harvests.Get(saved.Id)).Crates.Select(c => c.ContainerName).Distinct().ShouldBe(new[] { "Tub" });
        (await harvests.GetContainerNames()).Count.ShouldBe(4);
    }

    [Fact]
    public async Task A_mixed_tally_keeps_each_rows_container_and_a_new_name_joins_the_list()
    {
        var harvests = Resolve<HarvestAppService>();
        var saved = await harvests.Create(Harvest("Banyera", (30m, null), (30m, "banyera"), (8m, "ice   chest")));

        saved.Crates.Select(c => c.ContainerName).ShouldBe(new[] { "Banyera", "Banyera", "Ice chest" });
        (await harvests.GetContainerNames()).ShouldBe(new[] { "Banyera", "Crate", "Tub", "Styro box", "Ice chest" });

        // Without a container the tally has none, as before.
        var plain = await harvests.Create(Harvest(null, (25m, null)));
        plain.ContainerName.ShouldBeNull();
        plain.Crates.Single().ContainerName.ShouldBeNull();
    }

    [Fact]
    public async Task A_harvest_weighed_by_total_keeps_its_container()
    {
        var input = Harvest("Crate");
        input.TotalKg = 480;
        input.Boxes = 24;
        var saved = await Resolve<HarvestAppService>().Create(input);

        saved.ContainerName.ShouldBe("Crate");
        saved.Crates.ShouldBeEmpty();
    }

    [Fact]
    public async Task The_list_is_tidied_under_settings_and_a_harvest_keeps_a_removed_name()
    {
        var harvests = Resolve<HarvestAppService>();
        var saved = await harvests.Create(Harvest("Tub", (30m, null)));

        (await harvests.SaveContainerNames(new SaveHarvestContainersInput { Names = new List<string> { " banyera ", "Styro   box", "" } }))
            .ShouldBe(new[] { "Banyera", "Styro box" });
        (await Should.ThrowAsync<UserFriendlyException>(() => harvests.SaveContainerNames(new SaveHarvestContainersInput { Names = new List<string> { "Tub", "tub" } })))
            .Message.ShouldContain("twice");
        (await Should.ThrowAsync<UserFriendlyException>(() => harvests.SaveContainerNames(new SaveHarvestContainersInput { Names = new List<string> { new string('x', 41) } })))
            .Message.ShouldContain("too long");

        (await harvests.Get(saved.Id)).ContainerName.ShouldBe("Tub");
        Q(c => c.HarvestCrates.IgnoreQueryFilters().Single(x => x.HarvestId == saved.Id).ContainerName).ShouldBe("Tub");
    }

    [Fact]
    public async Task A_too_long_container_name_is_refused()
    {
        (await Should.ThrowAsync<UserFriendlyException>(() => Resolve<HarvestAppService>().Create(Harvest("Crate", (30m, new string('y', 41))))))
            .Message.ShouldContain("too long");
    }
}
