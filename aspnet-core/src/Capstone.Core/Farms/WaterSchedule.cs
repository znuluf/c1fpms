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
/// How often the farm measures one water-quality parameter (DEC-195): twice a day, or once every so many days.
/// A day on which a scheduled parameter is due and not measured is a gap in the daily records, like a missed feeding.
/// </summary>
public class WaterScheduleItem
{
    public string Code { get; set; }

    /// <summary>Readings expected on a day: 1, or 2 for a parameter measured morning and afternoon (DO, pH).</summary>
    public int PerDay { get; set; } = 1;

    /// <summary>Days between readings: 1 every day, 7 once a week. Always 1 when PerDay is 2.</summary>
    public int EveryDays { get; set; } = 1;
}

public static class WaterSchedule
{
    public const int MaxEveryDays = 14;

    /// <summary>The schedule a farm that tested every day had before DEC-195: the four readings needed at stocking, daily.</summary>
    public static readonly string CoreDailyJson = Write(ParameterCodes.RequiredAtStocking.Select(c => new WaterScheduleItem { Code = c }));

    public static List<WaterScheduleItem> Read(string json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return new List<WaterScheduleItem>();
        }

        try
        {
            return (JsonSerializer.Deserialize<List<WaterScheduleItem>>(json) ?? new List<WaterScheduleItem>())
                .Where(i => !string.IsNullOrWhiteSpace(i.Code))
                .Select(i => new WaterScheduleItem
                {
                    Code = i.Code,
                    PerDay = i.PerDay >= 2 ? 2 : 1,
                    EveryDays = i.PerDay >= 2 ? 1 : Math.Clamp(i.EveryDays, 1, MaxEveryDays),
                })
                .GroupBy(i => i.Code).Select(g => g.First()).ToList();
        }
        catch (JsonException)
        {
            return new List<WaterScheduleItem>();
        }
    }

    public static string Write(IEnumerable<WaterScheduleItem> items) =>
        JsonSerializer.Serialize(items.Select(i => new WaterScheduleItem { Code = i.Code, PerDay = i.PerDay, EveryDays = i.EveryDays }).ToList());

    public static string Describe(WaterScheduleItem i) => i.PerDay >= 2 ? "Twice a day"
        : i.EveryDays == 1 ? "Every day"
        : i.EveryDays == 7 ? "Once a week"
        : $"Every {i.EveryDays} days";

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
