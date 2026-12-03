using Capstone.Domain;
using System;

namespace Capstone.Production;

/// <summary>The kind of record an entry flag points at (DEC-188).</summary>
public enum EntryFlagRecord
{
    Log = 1,
    Feeding = 2,
    Harvest = 3,
    Sale = 4,
}

/// <summary>How an entry flag was answered (DEC-188).</summary>
public enum EntryFlagStatus
{
    /// <summary>Waiting for someone to check the entry.</summary>
    Open = 1,
    /// <summary>The entry was saved again and the check passed.</summary>
    Corrected = 2,
    /// <summary>Someone confirmed the entry is right, with a reason.</summary>
    Confirmed = 3,
    /// <summary>The entry was voided.</summary>
    Voided = 4,
}

/// <summary>
/// DEC-188: a save-time check that found something unusual in an entry (an ABW drop, a feed amount far above the
/// pond's average, weights that do not agree). The warning used to show once after saving and then disappear; a flag
/// keeps it on the entry until someone corrects it, confirms it is right (with a reason) or voids the entry.
/// </summary>
public class EntryFlag : FarmChildEntity
{
    public const int MaxKindLength = 40;
    public const int MaxMessageLength = 500;
    public const int MaxReasonLength = 300;
    public const int MaxLabelLength = 100;

    public EntryFlagRecord Record { get; set; }
    public Guid RecordId { get; set; }
    /// <summary>The batch the entry belongs to, when it has one (logs, feedings, harvests).</summary>
    public Guid? BatchId { get; set; }
    /// <summary>The entry's farm-local date and a short name ("Growth sample", "Feeding 06:00", "Sale DR-2026-0004"), kept so the list needs no join.</summary>
    public DateOnly EntryDate { get; set; }
    public string EntryLabel { get; set; }
    public string Kind { get; set; }
    public string Message { get; set; }
    public DateTime FlaggedAtUtc { get; set; }
    /// <summary>Who saved the entry that raised the flag; they, or someone who can edit any entry, may confirm it.</summary>
    public long? FlaggedByUserId { get; set; }
    public EntryFlagStatus Status { get; set; } = EntryFlagStatus.Open;
    public DateTime? ResolvedAtUtc { get; set; }
    public long? ResolvedByUserId { get; set; }
    /// <summary>Why the entry is right (required to confirm), or the void reason.</summary>
    public string Reason { get; set; }
}
