using Capstone.Domain;
using System;

namespace Capstone.Ponds;

/// <summary>
/// One round of pond preparation (Ref 4.3, AC-07). The first entry opens it (pond Under preparation); Mark Prepared sets
/// PreparedAtUtc (pond Prepared); stocking a batch from it sets UsedAtUtc. One open round (UsedAtUtc null) per pond.
/// </summary>
public class PondPreparationRound : FarmEntity
{
    public Guid PondId { get; set; }
    public DateTime StartedAtUtc { get; set; }
    public DateTime? PreparedAtUtc { get; set; }
    public long? PreparedByUserId { get; set; }
    public DateTime? UsedAtUtc { get; set; }

    /// <summary>A Prepared pond waiting this many days gets a warning to re-check it before stocking.</summary>
    public const int StaleAfterDays = 30;

    public bool IsOpen => UsedAtUtc == null;
    public bool IsPrepared => PreparedAtUtc != null;
}

/// <summary>What a preparation entry records (DEC-201).</summary>
public enum PreparationEntryKind
{
    /// <summary>Work done on the pond: drying, tilling, filling. Free text.</summary>
    Work = 1,

    /// <summary>Pond stock applied (lime, chlorine, fertilizer, probiotic): stock usage linked to the entry.</summary>
    Application = 2,
}

/// <summary>Why pond stock was applied during preparation (DEC-201).</summary>
public enum PreparationPurpose { Liming = 1, Disinfection = 2, Fertilization = 3, Probiotic = 4, Other = 5 }

/// <summary>
/// A dated preparation entry: work done (free text) or an application that uses pond stock (DEC-201). An application's
/// stock usage carries the entry's id; once the round is stocked the usage also carries the batch, so the batch's cost
/// and trace include it.
/// </summary>
public class PondPreparationEntry : FarmEntity
{
    public const int MaxDescriptionLength = 1000;

    public Guid RoundId { get; set; }
    public DateTime ObservedAtUtc { get; set; }
    public PreparationEntryKind Kind { get; set; } = PreparationEntryKind.Work;

    /// <summary>Applications only.</summary>
    public PreparationPurpose? Purpose { get; set; }

    /// <summary>The work done; for an application, an optional note (empty string when none).</summary>
    public string Description { get; set; }

    /// <summary>Client-generated id; a retried request returns the saved entry instead of adding a second one.</summary>
    public Guid ClientRequestId { get; set; } = Guid.NewGuid();
}
