using Capstone.Domain;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

namespace Capstone.ActivityLogs;

/// <summary>
/// DEC-264: the activity log in the farm's words. The audit store keeps code names (LogAppService.Create,
/// PondPreparationEntry, ObservedAtUtc = 2026-09-10T22:30:00Z); the page shows "Records · Added", "Pond preparation
/// entry", "Observed at = Sep 11, 2026 6:30 AM", and leaves out what only the system reads (ids, row versions, tenant).
/// </summary>
public static class ActivityWording
{
    private static readonly Dictionary<string, string> Areas = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Log"] = "Records", ["Feeding"] = "Feeding", ["FryDelivery"] = "Fry deliveries", ["Pond"] = "Ponds", ["Batch"] = "Batches",
        ["Cycle"] = "Cycles", ["Harvest"] = "Harvests", ["Sale"] = "Sales", ["Inventory"] = "Inventory", ["Supplier"] = "Suppliers",
        ["Hatchery"] = "Hatcheries", ["Customer"] = "Customers", ["Personnel"] = "Personnel", ["FarmUser"] = "Accounts",
        ["Profile"] = "My account", ["Compliance"] = "Documents", ["FarmSettings"] = "Farm settings", ["Account"] = "Sign-in",
    };

    private static readonly Dictionary<string, string> Verbs = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Create"] = "Added", ["Update"] = "Changed", ["Delete"] = "Deleted", ["Save"] = "Saved", ["SaveSheet"] = "Saved a feeding sheet",
        ["Void"] = "Voided", ["Close"] = "Closed", ["Reopen"] = "Reopened", ["Archive"] = "Archived", ["Restore"] = "Restored",
    };

    /// <summary>Properties only the system reads: not shown.</summary>
    private static readonly HashSet<string> Hidden = new(StringComparer.OrdinalIgnoreCase)
    {
        "Id", "TenantId", "RowVersion", "CreationTime", "CreatorUserId", "LastModificationTime", "LastModifierUserId",
        "IsDeleted", "DeleterUserId", "DeletionTime", "ClientRequestId", "NormalizedName", "ConcurrencyStamp",
    };

    public static string Area(string serviceShortName)
    {
        var key = (serviceShortName ?? string.Empty).Replace("AppService", string.Empty);
        return Areas.TryGetValue(key, out var name) ? name : Words(key);
    }

    public static string Action(string methodName) => Verbs.TryGetValue(methodName ?? string.Empty, out var verb) ? verb : Words(methodName);

    public static string Record(string typeShortName) => Words(typeShortName);

    public static string ChangeType(string changeType) => changeType switch
    {
        "Created" => "Added",
        "Updated" => "Changed",
        "Deleted" => "Deleted",
        _ => changeType,
    };

    /// <summary>The values worth reading, "Name = value", in farm time.</summary>
    public static List<string> Values(IEnumerable<(string Property, string Value)> values, TimeZoneInfo zone)
    {
        var shown = new List<string>();
        foreach (var (property, raw) in values)
        {
            if (Hidden.Contains(property))
            {
                continue;
            }

            var value = raw?.Trim('"');
            // Links to other records are ids nobody can read; the record itself is named in its own row.
            if (property.EndsWith("Id", StringComparison.Ordinal) && (value == null || Guid.TryParse(value, out _) || long.TryParse(value, out _)))
            {
                continue;
            }

            shown.Add($"{Words(property.EndsWith("Utc", StringComparison.Ordinal) ? property[..^3] : property)} = {Value(value, zone)}");
        }

        return shown;
    }

    private static string Value(string value, TimeZoneInfo zone)
    {
        if (string.IsNullOrEmpty(value) || value == "null")
        {
            return "(empty)";
        }

        if (value is "true" or "false")
        {
            return value == "true" ? "Yes" : "No";
        }

        if (Regex.IsMatch(value, @"^\d{4}-\d{2}-\d{2}T") && DateTime.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var at))
        {
            return FarmClock.ToLocal(DateTime.SpecifyKind(at, DateTimeKind.Utc), zone).ToString("MMM d, yyyy h:mm tt", CultureInfo.InvariantCulture);
        }

        if (Regex.IsMatch(value, @"^\d{4}-\d{2}-\d{2}$") && DateOnly.TryParse(value, CultureInfo.InvariantCulture, out var day))
        {
            return day.ToString("MMM d, yyyy", CultureInfo.InvariantCulture);
        }

        return value.Length > 80 ? value[..80] + "…" : value;
    }

    /// <summary>PondPreparationEntry → "Pond preparation entry"; PLAgeDays → "PL age days".</summary>
    public static string Words(string name)
    {
        if (string.IsNullOrEmpty(name))
        {
            return name;
        }

        var words = Regex.Matches(name, @"[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+").Select(m => m.Value).ToList();
        if (words.Count == 0)
        {
            return name;
        }

        return string.Join(' ', words.Select((w, i) => i == 0 ? Capital(w) : w.Length > 1 && w.All(char.IsUpper) ? w : w.ToLowerInvariant()));
    }

    private static string Capital(string word) => word.Length > 1 && word.All(char.IsUpper) ? word : char.ToUpperInvariant(word[0]) + word[1..].ToLowerInvariant();
}
