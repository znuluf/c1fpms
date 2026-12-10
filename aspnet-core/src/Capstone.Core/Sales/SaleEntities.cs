using Capstone.Domain;
using Capstone.Harvests;
using Capstone.Resources;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Capstone.Sales;

/// <summary>Computed from payments vs the sale total; Overdue is shown separately from DueDate (DEC-67).</summary>
public enum PaymentStatus { Unpaid = 1, Partial = 2, Paid = 3 }

/// <summary>
/// How a sale line's price per kg was agreed (DEC-80). Fixed: the price is typed. BaseGrams (DEC-210, "Base-15"): a base price for shrimp of the base grams,
/// plus a step for each gram above it, e.g. ₱210 at 10 g + ₱5/g → ₱220.40 at 12.08 g. Values 3 (by count) and 4 (price
/// table) were removed in DEC-208; never reuse them.
/// </summary>
public enum PriceMethod { Fixed = 1, BaseGrams = 2 }

/// <summary>
/// Harvest sale (Ref 7.3). One sale can include grades from several harvests. The printable dispatch receipt is an
/// internal document, not an official receipt (D-18). Its number comes from NumberSequence and is never reused.
/// </summary>
public class Sale : FarmEntity
{
    /// <summary>Set by the form that created the record (DEC-133): a retried save returns this record instead of a second one.</summary>
    public Guid? ClientRequestId { get; set; }

    /// <summary>Optimistic concurrency (DEC-133): a correction from a stale page is refused, not saved over another.</summary>
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] RowVersion { get; set; }

    public const int MaxTextLength = 200;
    public const int MaxShortLength = 100;
    public const int MaxReceiptNoLength = 30;

    public Guid CustomerId { get; set; }
    public Customer Customer { get; set; }
    public DateOnly SaleDate { get; set; }

    /// <summary>Generated at save (e.g. "DR-2026-0001"), unique per farm; a voided sale keeps its number.</summary>
    public string DispatchReceiptNo { get; set; }

    public string PaymentTerms { get; set; }

    /// <summary>Optional credit due date; unpaid or partly paid past it shows Overdue (DEC-67).</summary>
    public DateOnly? DueDate { get; set; }

    public string VoidReason { get; set; }

    public List<SaleLine> Lines { get; set; } = new();
    public List<SalePayment> Payments { get; set; } = new();

    /// <summary>The boxes the shrimp was handed over in (DEC-228), as groups of boxes of one kind and their kg. Optional.</summary>
    public List<SaleBox> Boxes { get; set; } = new();

    public decimal Total => Lines.Sum(l => l.Amount);
    public decimal Paid => Payments.Sum(p => p.Amount);

    public PaymentStatus Status => Paid <= 0 ? PaymentStatus.Unpaid : Paid >= Total ? PaymentStatus.Paid : PaymentStatus.Partial;

    public bool IsOverdue(DateOnly today) => DueDate.HasValue && DueDate.Value < today && Status != PaymentStatus.Paid;
}

/// <summary>Kg sold from one harvest (farm weight), with the customer's accepted kg when re-weighed (DEC-67, DEC-191).</summary>
public class SaleLine : FarmChildEntity
{
    public Guid SaleId { get; set; }
    public Guid HarvestId { get; set; }
    public Harvest Harvest { get; set; }
    public decimal Kg { get; set; }
    public decimal? CustomerAcceptedKg { get; set; }
    /// <summary>The agreed price; with BaseGrams it is normally the computed price but may be overridden (warns, DEC-80).</summary>
    public decimal PricePerKg { get; set; }

    public PriceMethod PriceMethod { get; set; } = PriceMethod.Fixed;

    // BaseGrams inputs, kept on the line so later changes to the customer's terms never alter this sale (DEC-80).
    public decimal? BasePricePerKg { get; set; }
    public decimal? BaseGrams { get; set; }
    public decimal? StepPerG { get; set; }

    /// <summary>The ABW the price was based on (the harvest's sampled ABW unless the customer sampled their own).</summary>
    public decimal? PriceAbwG { get; set; }

    /// <summary>(CustomerAcceptedKg or Kg) × PricePerKg, rounded to centavos.</summary>
    public decimal Amount => Math.Round((CustomerAcceptedKg ?? Kg) * PricePerKg, 2, MidpointRounding.AwayFromZero);

    /// <summary>Base price + (ABW − base grams) × step, ABW to 0.01 g and the result to centavos (DEC-80).</summary>
    public static decimal BaseGramsPrice(decimal basePricePerKg, decimal baseGrams, decimal stepPerG, decimal abwG) =>
        Math.Round(basePricePerKg + (Math.Round(abwG, 2, MidpointRounding.AwayFromZero) - baseGrams) * stepPerG, 2, MidpointRounding.AwayFromZero);

    /// <summary>Pieces per kg from ABW, as a whole count: 1000 ÷ 12.08 g = 82.8 → 83 (DEC-82).</summary>
    public static decimal CountFromAbw(decimal abwG) => WholeCount(1000m / Math.Round(abwG, 2, MidpointRounding.AwayFromZero));

    public static decimal WholeCount(decimal count) => Math.Round(count, 0, MidpointRounding.AwayFromZero);
}

/// <summary>
/// A group of boxes handed to the customer on a sale (DEC-228): how many boxes of one container, and the kg in them. A part-full
/// box is a group of its own. Record only: the kg sold and the price come from the sale lines, never from the boxes.
/// </summary>
public class SaleBox : FarmChildEntity
{
    public const int MaxGroups = 20;
    public const int MaxCount = 5000;

    public Guid SaleId { get; set; }

    /// <summary>1, 2, 3 … in the order entered.</summary>
    public int RowNo { get; set; }

    /// <summary>The container (usually a Box) the shrimp was packed in.</summary>
    public Guid? ContainerTypeId { get; set; }

    /// <summary>The container's name when saved, so renaming it does not change this receipt.</summary>
    public string ContainerName { get; set; }

    public int Count { get; set; }

    /// <summary>The shrimp kg in these boxes together.</summary>
    public decimal Kg { get; set; }
}

/// <summary>A payment received for a sale. Payments can be recorded after the batch and cycle are closed.</summary>
public class SalePayment : FarmEntity
{
    public const int MaxTextLength = 200;

    /// <summary>Set by one AddPayment submission; a retry returns this payment's sale instead of creating a duplicate.</summary>
    public Guid? ClientRequestId { get; set; }

    public Guid SaleId { get; set; }
    public DateOnly PaidOn { get; set; }
    public decimal Amount { get; set; }
    public string Method { get; set; }
    public string Note { get; set; }
}
