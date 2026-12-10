using Capstone.Domain;
using Capstone.Production;
using Capstone.Resources;
using System;
using System.Collections.Generic;
using System.Linq.Expressions;

namespace Capstone.Harvests;

/// <summary>
/// Partial, Final (stored as Total) or Emergency harvest (DEC-140). Emergency was removed in step E and became Total on a
/// Failed batch, otherwise Partial (conversion 7); it is its own type again, and it is never a batch failure. What marks a
/// Stocked batch Harvested is whether the harvest empties the pond (<see cref="Harvest.EmptiesPond"/>), not the type alone.
/// </summary>
public enum HarvestType { Partial = 1, Total = 2, Emergency = 3 }

/// <summary>Why an Emergency harvest was made (DEC-140).</summary>
public enum EmergencyReason { DiseaseConcern = 1, PoorWaterConditions = 2, Weather = 3, MarketOpportunity = 4, Other = 5 }

/// <summary>Why harvested kg were not sold (DEC-67).</summary>
public enum DisposalReason { StaffOrHomeUse = 1, GivenAway = 2, SpoiledOrLost = 3, Other = 4 }

/// <summary>Harvest record (Ref 7.1).</summary>
public class Harvest : FarmEntity
{
    /// <summary>Set by the form that created the record (DEC-133): a retried save returns this record instead of a second one.</summary>
    public Guid? ClientRequestId { get; set; }

    /// <summary>Optimistic concurrency (DEC-133): a correction from a stale page is refused, not saved over another.</summary>
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] RowVersion { get; set; }

    public const int MaxNotesLength = 1000;

    public Guid BatchId { get; set; }
    public PondBatch Batch { get; set; }
    /// <summary>When the harvest started (the harvest's date and time).</summary>
    public DateTime HarvestedAtUtc { get; set; }

    /// <summary>When the harvest ended (DEC-229). Optional; not before it started and within a day of it.</summary>
    public DateTime? EndedAtUtc { get; set; }

    public const int MaxDeliveryReceiptNoLength = 30;

    /// <summary>
    /// The serial on the farm's pre-printed delivery receipt pad (DEC-229), e.g. "5589", so the paper and the record match.
    /// Optional; one harvest per number.
    /// </summary>
    public string DeliveryReceiptNo { get; set; }

    /// <summary>The people who harvested (DEC-229). Optional.</summary>
    public List<HarvestCrewMember> Crew { get; set; } = new();

    public HarvestType HarvestType { get; set; }

    public const int MaxEmergencyNoteLength = 300;

    /// <summary>Emergency harvests only (DEC-140): are there still shrimp in the pond afterwards? Null for Partial and Final.</summary>
    public bool? ShrimpLeft { get; set; }

    /// <summary>Emergency harvests only (DEC-140): why the harvest was made.</summary>
    public EmergencyReason? EmergencyReason { get; set; }

    /// <summary>A short explanation of an Emergency harvest; required when the reason is Other.</summary>
    public string EmergencyNote { get; set; }

    /// <summary>
    /// The day the farmer chose to follow up shrimp still unsold (DEC-140). Null: the farm's follow-up period after the harvest
    /// date. Only meaningful while kilos are neither sold nor recorded as not sold; it is never used to mark them consumed.
    /// </summary>
    public DateOnly? FollowUpOn { get; set; }

    /// <summary>True when the harvest ends the batch's production: a Final harvest, or an Emergency one with no shrimp left (DEC-140).</summary>
    public bool EmptiesPond => HarvestType == HarvestType.Total || (HarvestType == HarvestType.Emergency && ShrimpLeft == false);

    /// <summary>The same rule as <see cref="EmptiesPond"/>, for queries the database runs.</summary>
    public static readonly Expression<Func<Harvest, bool>> EmptiesPondExpression =
        h => h.HarvestType == HarvestType.Total || (h.HarvestType == HarvestType.Emergency && h.ShrimpLeft == false);

    /// <summary>
    /// Lot code (DEC-83), e.g. 26-0-24-03-07-02: issued when the harvest is saved and never changed or reused, so it matches
    /// what was printed on crates and receipts. Null until the farm's address allows one (the harvest saves with a warning).
    /// </summary>
    public string LotCode { get; set; }

    /// <summary>
    /// The customer the harvest was for, when one customer harvested or ordered it ("Name of Customer" on the tally sheet,
    /// DEC-81). Optional context: the sale is still recorded separately, so a harvest can be split between customers.
    /// </summary>
    public Guid? CustomerId { get; set; }
    public Customer Customer { get; set; }

    public decimal TotalKg { get; set; }
    public int? Boxes { get; set; }

    /// <summary>Sampled ABW at harvest (g). Worked out from the sample when both sample fields are given (DEC-80).</summary>
    public decimal? AbwG { get; set; }

    /// <summary>For a Partial harvest, use this harvest ABW for remaining-biomass estimates until a newer growth sample (DEC-142). Existing records default to false.</summary>
    public bool UseHarvestAbwForBiomass { get; set; }

    /// <summary>Optional ABW sample: total weight of the counted shrimp (g), e.g. 5,002 g (DEC-80).</summary>
    public decimal? AbwSampleWeightG { get; set; }

    /// <summary>Optional ABW sample: pieces counted, e.g. 414 (DEC-80). ABW = weight ÷ pieces, rounded to 0.01 g.</summary>
    public int? AbwSamplePieces { get; set; }

    /// <summary>Optional counted pieces; when given it replaces the estimate from kg and ABW (R-36).</summary>
    public long? FinalCount { get; set; }

    public List<HarvestDisposal> Disposals { get; set; } = new();

    /// <summary>Optional crate-by-crate weigh tally (DEC-80). When present, TotalKg is its sum and Boxes its count.</summary>
    public List<HarvestCrate> Crates { get; set; } = new();

    /// <summary>ABW from a sample, rounded to 0.01 g like the paper tally (5,002 g ÷ 414 = 12.08 g).</summary>
    public static decimal AbwFromSample(decimal weightG, int pieces) =>
        Math.Round(weightG / pieces, 2, MidpointRounding.AwayFromZero);
}

/// <summary>One weighed crate (tub, box, banyera) on the harvest tally sheet (DEC-80).</summary>
public class HarvestCrate : FarmChildEntity
{
    public const int MaxCrates = 1000;

    public Guid HarvestId { get; set; }

    /// <summary>1, 2, 3 … in the order weighed; set by the server from the list order.</summary>
    public int CrateNo { get; set; }

    /// <summary>Net shrimp kg (the scale reading minus TareKg); the harvest total is Σ Kg.</summary>
    public decimal Kg { get; set; }

    /// <summary>The farm's container type, when one was chosen. Optional.</summary>
    public System.Guid? ContainerTypeId { get; set; }

    /// <summary>The container type's name when saved, so renaming the type does not change this tally.</summary>
    public string ContainerName { get; set; }

    /// <summary>Empty container weight subtracted when saved; null when the weight was shrimp only.</summary>
    public decimal? TareKg { get; set; }

    /// <summary>The scale reading with the container (Kg + TareKg); null when no tare was subtracted.</summary>
    public decimal? GrossKg { get; set; }

    /// <summary>
    /// The sale this crate was dispatched on (DEC-86), so each customer's dispatch receipt can list their own crates. Optional:
    /// null while the crate is unsold or the sale was recorded without crates. A crate is on at most one sale.
    /// </summary>
    public System.Guid? SaleId { get; set; }
}

/// <summary>One of the people who harvested (DEC-229): a farm account, with its name as it was, so the record keeps it.</summary>
public class HarvestCrewMember : FarmChildEntity
{
    public const int MaxCrew = 30;
    public const int MaxNameLength = 130;

    public Guid HarvestId { get; set; }
    public long UserId { get; set; }
    public string Name { get; set; }
}

/// <summary>Harvested kg kept, given away or lost instead of sold (DEC-67).</summary>
public class HarvestDisposal : Abp.Domain.Entities.Auditing.FullAuditedEntity<Guid>, Abp.Domain.Entities.IMustHaveTenant
{
    public const int MaxNoteLength = 300;

    /// <summary>Farm scope. Full audit fields retain who recorded, corrected or removed this disposition.</summary>
    public int TenantId { get; set; }

    public Guid HarvestId { get; set; }
    public decimal Kg { get; set; }
    public DisposalReason Reason { get; set; }
    public string Note { get; set; }
}
