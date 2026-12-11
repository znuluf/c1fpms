using Capstone.ActivityLogs;
using Capstone.Domain;
using Shouldly;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-264: the activity log reads in the farm's words, not code names.</summary>
public class ActivityWording_Tests
{
    [Fact]
    public void Code_names_read_as_words()
    {
        ActivityWording.Area("LogAppService").ShouldBe("Records");
        ActivityWording.Action("SaveSheet").ShouldBe("Saved a feeding sheet");
        ActivityWording.Action("RecordWaterQualityAction").ShouldBe("Record water quality action");
        ActivityWording.Record("PondPreparationEntry").ShouldBe("Pond preparation entry");
        ActivityWording.Words("PlAgeDays").ShouldBe("Pl age days");
    }

    [Fact]
    public void Values_hide_system_fields_and_show_farm_time()
    {
        var zone = FarmClock.Resolve(FarmClock.DefaultTimeZone);
        var shown = ActivityWording.Values(new[]
        {
            ("Id", "\"5b76\""), ("RowVersion", "\"AAAA\""), ("RoundId", "\"44e15778-ff74-452c-5149-08df57aa088b\""),
            ("ObservedAtUtc", "\"2026-09-10T22:30:00Z\""), ("Description", "\"Drained\""), ("IsActive", "true"),
        }, zone);
        shown.ShouldBe(new[] { "Observed at = Sep 11, 2026 6:30 AM", "Description = Drained", "Is active = Yes" });
    }
}
