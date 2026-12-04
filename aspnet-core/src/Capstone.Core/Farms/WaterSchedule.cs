using Capstone.ReferenceData;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

namespace Capstone.Farms;

/// <summary>The unit harvest weights are entered and shown in (DEC-195). Weights are always stored in kg.</summary>
public enum HarvestWeightUnit
{
    Kg = 1,
    Tonne = 2,
}

/// <summary>
/// How often the farm measures one water-quality parameter (DEC-195, DEC-196): a number of readings in each period of
/// days, the periods counted in days of culture from stocking. Twice a day is 2 per 1 day; three times a week is 3 per
/// 7 days, the weeks being the batch's weeks of culture: DOC 0 to 6 (the stocking day is DOC 0), 7 to 13 and so on.
/// </summary>
public class WaterScheduleItem
{
    public string Code { get; set; }

    /// <summary>Readings expected in each period.</summary>
    public int Times { get; set; } = 1;

    /// <summary>The period's length in days: 1 a day, 7 a week.</summary>
    public int PeriodDays { get; set; } = 1;
}

public static class WaterSchedule
{
    public const int MaxPeriodDays = 30;
    public const int MaxTimesPerDay = 8;

    /// <summary>The schedule a farm that tested every day had before DEC-195: the four readings needed at stocking, daily.</summary>
    public static readonly string CoreDailyJson = Write(ParameterCodes.RequiredAtStocking.Select(c => new WaterScheduleItem { Code = c }));

    /// <summary>Whether a frequency can be scheduled: 1 to 8 readings a day, or up to one a day over a longer period.</summary>
    public static bool IsValid(int times, int periodDays) =>
        periodDays is >= 1 and <= MaxPeriodDays && times >= 1 && times <= (periodDays == 1 ? MaxTimesPerDay : periodDays);

    public static List<WaterScheduleItem> Read(string json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return new List<WaterScheduleItem>();
        }

        try
        {
            return (JsonSerializer.Deserialize<List<WaterScheduleItem>>(json) ?? new List<WaterScheduleItem>())
                .Where(i => !string.IsNullOrWhiteSpace(i.Code) && IsValid(i.Times, i.PeriodDays))
                .GroupBy(i => i.Code).Select(g => g.First()).ToList();
        }
        catch (JsonException)
        {
            return new List<WaterScheduleItem>();
        }
    }

    public static string Write(IEnumerable<WaterScheduleItem> items) =>
        JsonSerializer.Serialize(items.Select(i => new WaterScheduleItem { Code = i.Code, Times = i.Times, PeriodDays = i.PeriodDays }).ToList());

    /// <summary>"Once a day", "Twice a day", "3 times a week", "Once every 10 days".</summary>
    public static string Describe(WaterScheduleItem i)
    {
        var times = i.Times == 1 ? "Once" : i.Times == 2 ? "Twice" : $"{i.Times} times";
        var period = i.PeriodDays == 1 ? "a day" : i.PeriodDays == 7 ? "a week" : i.PeriodDays == 14 ? "every 2 weeks" : $"every {i.PeriodDays} days";
        return $"{times} {period}";
    }

    /// <summary>The DOC period a day of culture falls in (DOC 0 onward): DOC 9 with weekly periods is week 2, DOC 7 to 13.</summary>
    public static (int Start, int End) PeriodOf(int doc, int periodDays)
    {
        var start = doc / periodDays * periodDays;
        return (start, start + periodDays - 1);
    }

    /// <summary>The short name used in reminders: "DO", "pH", "salinity".</summary>
    public static string ShortName(string code, string fallback = null) => code switch
    {
        ParameterCodes.DO => "DO",
        ParameterCodes.PH => "pH",
        ParameterCodes.Temperature => "temperature",
        ParameterCodes.Salinity => "salinity",
        ParameterCodes.Tan => "ammonia (TAN)",
        ParameterCodes.Nitrite => "nitrite",
        ParameterCodes.Alkalinity => "alkalinity",
        ParameterCodes.Nitrate => "nitrate",
        _ => string.IsNullOrWhiteSpace(fallback) ? code : fallback,
    };
}
