using System;
using Abp.UI;

namespace Capstone.Domain;

/// <summary>
/// DEC-262: the time an action was done (marked prepared, stocking finished, action taken, batch or cycle closed).
/// The person may give a past time, for records written up later; left empty it is now. It is never in the future
/// and never before the record it follows.
/// </summary>
public static class ActionTime
{
    /// <summary>A few minutes of clock difference between a tablet and the server are allowed.</summary>
    private static readonly TimeSpan Tolerance = TimeSpan.FromMinutes(5);

    /// <param name="at">The time given (ISO with offset), or null for now.</param>
    /// <param name="notBeforeUtc">The earliest allowed time, such as the last entry's time; null for no limit.</param>
    /// <param name="zone">The farm's time zone, for the message.</param>
    /// <param name="what">The field, for the message, e.g. "The prepared date".</param>
    /// <param name="notBeforeWhat">What the earliest time is, e.g. "the last preparation entry".</param>
    public static DateTime Resolve(DateTime? at, DateTime? notBeforeUtc, TimeZoneInfo zone, string what, string notBeforeWhat)
    {
        var nowUtc = DateTime.UtcNow;
        if (at == null)
        {
            return nowUtc;
        }

        var utc = FarmClock.ToUtc(at.Value);
        if (utc > nowUtc.Add(Tolerance))
        {
            throw new UserFriendlyException($"{what} cannot be in the future.");
        }

        if (notBeforeUtc != null && utc < FarmClock.ToUtc(notBeforeUtc.Value))
        {
            var bound = FarmClock.ToLocal(notBeforeUtc.Value, zone);
            throw new UserFriendlyException($"{what} cannot be before {notBeforeWhat} ({bound:MMM d, yyyy h:mm tt}).");
        }

        return utc > nowUtc ? nowUtc : utc;
    }
}
