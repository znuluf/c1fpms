using Capstone.Domain;
using Capstone.Ponds;
using Capstone.Production;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace Capstone.Resources;

/// <summary>
/// Current or past status of a fry delivery. "Stocked" is not stored: it is shown when a cycle uses the delivery.
/// Rejected: fry refused at arrival. Cancelled: an order that never shipped (DEC-131). In transit (2) was removed (DEC-180):
/// the farm logs an order and its arrival, not the trip; the number stays unused.
/// </summary>
public enum FryDeliveryStatus { Ordered = 1, Received = 3, Rejected = 4, Cancelled = 5 }

/// <summary>The steps a delivery may take next (DEC-131). Received is reached only through Receive, which takes the count.</summary>
public static class FryDeliveryFlow
{
    public static IReadOnlyList<FryDeliveryStatus> Next(FryDeliveryStatus current) => current switch
    {
        // An order is received, refused at the gate, or cancelled before it comes (DEC-180).
        FryDeliveryStatus.Ordered => new[] { FryDeliveryStatus.Received, FryDeliveryStatus.Rejected, FryDeliveryStatus.Cancelled },
        // Turned away after arriving (failed the gate check), as long as nothing was stocked from it.
        FryDeliveryStatus.Received => new[] { FryDeliveryStatus.Rejected },
        _ => Array.Empty<FryDeliveryStatus>(),
    };

    public static bool IsEnded(FryDeliveryStatus status) => status is FryDeliveryStatus.Rejected or FryDeliveryStatus.Cancelled;
}

/// <summary>One delivery of post-larvae from a hatchery (Log Fries, Ref 3.1a). Exactly one delivery starts one production cycle.</summary>
public class FryDelivery : FarmEntity
{
    public const int MaxReceiptNoLength = 100;
    public const int MaxNotesLength = 500;
    public const long MaxPl = 10_000_000;
    public const int MaxPermitLength = 100;
    public const int MaxFarmReferenceLength = 20;

    public Guid HatcheryId { get; set; }
    public HatcherySource Hatchery { get; set; }

    /// <summary>The number on the hatchery's delivery receipt (unique per hatchery), recorded when fry arrive (DEC-186).</summary>
    public string FryReceiptNo { get; set; }

    /// <summary>
    /// DEC-265: the farm's own reference for the delivery, set when the fry arrive: the hatchery's short code and the
    /// arrival date ("SNA-260913"), "-2" for its second delivery that day. Empty while the fry are on order.
    /// </summary>
    public string FarmReference { get; set; }

    public DateOnly DeliveryDate { get; set; }

    /// <summary>PL age in days (PL12 = 12). Null only for deliveries converted from before step C.</summary>
    public int? PlAgeDays { get; set; }

    /// <summary>
    /// PL counted at the farm (DEC-93). Stocking counts, survival and density are worked out from this. Null until the fry
    /// arrive (DEC-131): an order has no count.
    /// </summary>
    public long? PlReceived { get; set; }

    /// <summary>When the fry arrived at the farm (DEC-131); null until received. DeliveryDate is then its farm date.</summary>
    public DateTime? ReceivedAtUtc { get; set; }

    /// <summary>
    /// PL on the hatchery's papers (purchase order or invoice), when known (DEC-93). Hatcheries usually add extra, so the
    /// farm's count can be higher; it is shown beside the count and never used in calculations.
    /// </summary>
    public long? PlOrdered { get; set; }

    /// <summary>
    /// The total on the hatchery's receipt, as written on it (DEC-202). Never worked out from a price per PL. The fry
    /// cost of each pond batch is this total shared by PL stocked.
    /// </summary>
    public decimal? CostPhp { get; set; }
    public string Notes { get; set; }

    /// <summary>How the farm reached PL counted (DEC-256); Total for deliveries from before bags were recorded.</summary>
    public FryCountMethod CountMethod { get; set; } = FryCountMethod.Total;

    /// <summary>Bags the fry came in (DEC-256), when recorded.</summary>
    public int? BagCount { get; set; }


    /// <summary>Optional Shrimp Fry Source Certification (SFSC) number for this delivery (DEC-70).</summary>
    public string SfscNo { get; set; }

    /// <summary>Set by Finish stocking (DEC-63): the delivery is accounted for and cannot be stocked from again.</summary>
    public DateTime? StockingFinishedAtUtc { get; set; }

    public long? StockingFinishedByUserId { get; set; }

    public bool IsStockingFinished => StockingFinishedAtUtc.HasValue;

    [Timestamp]
    public byte[] RowVersion { get; set; }
}

/// <summary>
/// How the farm reached PL counted (DEC-256). Total: typed as one number. PerBag: bag by bag, numbered 1 to the bags
/// received, each typed with the PL counted in it; PL counted is their sum.
/// </summary>
public enum FryCountMethod { Total = 0, PerBag = 1 }

/// <summary>The most bags a delivery can record (DEC-256).</summary>
public static class FryBags
{
    public const int Max = 1000;
}

/// <summary>One bag of a delivery counted bag by bag (DEC-256): its number (1 to the bags received) and the PL in it.</summary>
public class FryDeliveryBag : FarmEntity
{
    public Guid DeliveryId { get; set; }
    public int BagNo { get; set; }
    public long PlCount { get; set; }
}

/// <summary>Dated status history of a delivery (AC-06). The current status is the latest change; who made it is CreatorUserId.</summary>
public class FryDeliveryStatusChange : FarmEntity
{
    public const int MaxNoteLength = 500;

    public Guid DeliveryId { get; set; }
    public FryDeliveryStatus Status { get; set; }
    public DateTime ChangedAtUtc { get; set; }
    public string Note { get; set; }
}

/// <summary>Why PL of a delivery were not stocked (DEC-63).</summary>
/// <summary>
/// Why PL were not stocked (DEC-63). Finish stocking now records one LeftOver line ("Not stocked"), PL counted minus PL stocked, with the
/// reason typed in its note (DEC-259): farms do not count dead or discarded fry. 1 to 4 are kept for older records.
/// </summary>
public enum ShortfallReason { DeadOnArrival = 1, Discarded = 2, Returned = 3, CountDifference = 4, LeftOver = 5 }

/// <summary>
/// PL of a delivery that were not stocked, recorded at Finish stocking (DEC-63) so that
/// PL received = Σ stocking counts + Σ shortfall counts.
/// </summary>
public class FryDeliveryShortfall : FarmEntity
{
    public const int MaxNoteLength = 500;

    public Guid DeliveryId { get; set; }
    public ShortfallReason Reason { get; set; }
    public long Count { get; set; }
    public string Note { get; set; }
}


/// <summary>
/// A human-planned destination for part of a fry delivery. This is a reservation only: it does not stock a pond or
/// create a production batch. A reservation is active until released or fulfilled by an actual stocking batch.
/// </summary>
public class FryDeliveryPondAllocation : FarmEntity
{
    public Guid DeliveryId { get; set; }
    public Guid PondId { get; set; }
    public Pond Pond { get; set; }
    public long PlannedPlCount { get; set; }

    /// <summary>Set when the delivery is cancelled/rejected; cleared if that status step is undone.</summary>
    public DateTime? ReleasedAtUtc { get; set; }

    /// <summary>Set only when an actual PondBatch is created for this planned allocation.</summary>
    public DateTime? FulfilledAtUtc { get; set; }
    public Guid? PondBatchId { get; set; }

    public bool IsActive => !ReleasedAtUtc.HasValue && !FulfilledAtUtc.HasValue;
}

/// <summary>DEC-265: builds a fry delivery's farm reference from the hatchery's short code and the farm date it arrived.</summary>
public static class FryReference
{
    /// <summary>"SNA-260913"; the n-th delivery from the hatchery that day adds "-n" from the second on.</summary>
    public static string For(string hatcheryCode, DateOnly arrived, int n = 1)
    {
        var code = string.IsNullOrWhiteSpace(hatcheryCode) ? "FRY" : hatcheryCode.Trim().ToUpperInvariant();
        var root = $"{code}-{arrived:yyMMdd}";
        return n <= 1 ? root : $"{root}-{n}";
    }
}

