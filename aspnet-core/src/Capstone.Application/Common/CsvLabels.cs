using Capstone.Harvests;
using Capstone.Logbooks;
using Capstone.Ponds;
using Capstone.Production;
using System;
using System.Text;

namespace Capstone.Common;

/// <summary>
/// The words a CSV export writes for a choice (DEC-251): the same as on screen (angular labels.ts), never the code name.
/// "WaterExchange" is written "Water exchange", "ChemicalApplication" "Pond application", HarvestType.Total "Final".
/// </summary>
public static class CsvLabels
{
    public static string Of(Enum value) => value switch
    {
        null => string.Empty,
        LogType t => Capitalise(LogAppService.Describe(t)),
        HarvestType.Total => "Final",
        MortalityCause.Others => "Other",
        PostProductionActivity.SludgeRemoval => "Black soil removal",
        PostProductionActivity.Drying => "Sun drying",
        FarmingSystem.SemiIntensive => "Semi-intensive",
        FarmingSystem.SuperIntensive => "Super-intensive",
        PondConstructionType.HdpeLined => "HDPE-lined",
        CycleOutcome.Failed => "Failed cycle",
        _ => Words(value.ToString()),
    };

    /// <summary>"WaterQuality" → "Water quality"; a name that is not a defined value (a number) is kept as it is.</summary>
    public static string Words(string name)
    {
        if (string.IsNullOrEmpty(name) || !char.IsLetter(name[0]))
        {
            return name ?? string.Empty;
        }

        var text = new StringBuilder(name.Length + 4);
        for (var i = 0; i < name.Length; i++)
        {
            var c = name[i];
            if (i > 0 && char.IsUpper(c))
            {
                text.Append(' ').Append(char.ToLowerInvariant(c));
            }
            else
            {
                text.Append(c);
            }
        }

        return text.ToString();
    }

    private static string Capitalise(string text) => string.IsNullOrEmpty(text) ? text : char.ToUpperInvariant(text[0]) + text[1..];
}
