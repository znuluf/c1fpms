using Capstone.Domain;
using System;

namespace Capstone.Inventory;

/// <summary>
/// Where an inventory product is used (DEC-189): Feed Stocks go to the shrimp through feeding; Pond Stocks (lime,
/// probiotics, disinfectants, minerals, supplements, medicines) go into the pond through Pond application. Anything
/// finer is the item's type, from the farm's own preset list (DEC-179). Values 3 to 5 (DEC-159) are now Pond Stocks.
/// </summary>
public enum InventoryCategory
{
    /// <summary>Feed Stocks: shrimp feed, used through feeding.</summary>
    Feed = 1,

    /// <summary>Pond Stocks: everything applied to the pond or water, used through Pond application.</summary>
    PondStock = 2,
}

public enum StockMovementType { Receipt = 1, Usage = 2, Adjustment = 3 }

/// <summary>A Feed Stock or a Pond Stock (Refs 3.2, 3.3; DEC-189).</summary>
public class InventoryItem : FarmEntity
{
    public const int MaxNameLength = 150;
    public const int MaxShortLength = 100;

    public InventoryCategory Category { get; set; }
    public string Brand { get; set; }
    public string ProductName { get; set; }
    /// <summary>The item's type within its category (DEC-179): a feed's starter, grower or finisher, or a type the farm set up.</summary>
    public string FeedType { get; set; }
    public string Unit { get; set; } = "kg";
    public decimal? ReorderLevel { get; set; }
    public bool IsActive { get; set; } = true;

    /// <summary>Base units per container/pack (for example 20 kg per sack); receipts can be entered in containers/packs (DEC-68).</summary>
    public decimal? PackSize { get; set; }

    /// <summary>Container/package label (e.g. sack, pack, container, bag, bottle). Defaults by category when blank.</summary>
    public string PackLabel { get; set; }

    public const int MaxPackLabelLength = 20;

    public static string DefaultPackLabel(InventoryCategory category) => category switch
    {
        InventoryCategory.Feed => "sack",
        _ => "pack",
    };

    /// <summary>The category as the farm says it, for reports and trace records (DEC-189).</summary>
    public static string CategoryLabel(InventoryCategory category) => category switch
    {
        InventoryCategory.Feed => "Feed Stocks",
        _ => "Pond Stocks",
    };

    public string EffectivePackLabel => string.IsNullOrWhiteSpace(PackLabel) ? DefaultPackLabel(Category) : PackLabel.Trim();

    /// <summary>Default withdrawal period, pre-filled on a chemical application (DEC-57).</summary>
    public int? DefaultWithdrawalDays { get; set; }

    /// <summary>
    /// The short code the farm uses for the product, e.g. "N314" for a feed by stage (DEC-98). Technicians know feeds by
    /// it, so it leads wherever the product is shown.
    /// </summary>
    public string Code { get; set; }

    public const int MaxCodeLength = 20;

    /// <summary>"N314 · Uni-President Nu Ri" when the product has a code (the code is not repeated), else "Brand Product".</summary>
    public string DisplayName
    {
        get
        {
            var name = string.IsNullOrWhiteSpace(Brand) ? ProductName : $"{Brand} {ProductName}";
            if (string.IsNullOrWhiteSpace(Code))
            {
                return name;
            }

            var rest = System.Text.RegularExpressions.Regex.Replace(name ?? string.Empty, $@"\s*\b{System.Text.RegularExpressions.Regex.Escape(Code)}\b", string.Empty,
                System.Text.RegularExpressions.RegexOptions.IgnoreCase).Trim();
            return string.IsNullOrEmpty(rest) ? Code : $"{Code} · {rest}";
        }
    }
}

public class InventoryLot : FarmEntity
{
    public const int MaxLotLength = 100;

    public Guid ItemId { get; set; }
    public InventoryItem Item { get; set; }
    public string LotNumber { get; set; }
    public DateOnly ReceivedDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }
    /// <summary>The supplier's name as on the receipt; kept in step with the supplier record when it is renamed (DEC-247).</summary>
    public string Supplier { get; set; }

    /// <summary>DEC-247: the supplier on the Suppliers tab. Null only for lots with no supplier.</summary>
    public Guid? SupplierId { get; set; }

    /// <summary>Unit cost in PHP from the lot's receipt (lot-based cost, DEC-43). Null when the receipt had no cost.</summary>
    public decimal? UnitCost { get; set; }

    /// <summary>Set when a usage takes the lot below zero; the Owner reconciles it (AC-12).</summary>
    public bool NeedsReconciliation { get; set; }

    /// <summary>
    /// DEC-246: the supplier receipt this lot came in on; the lines of one receipt share it. Null on lots recorded before
    /// it, which are grouped by category, receipt number, date and supplier instead.
    /// </summary>
    public Guid? ReceiptId { get; set; }

    public const int MaxVoidReasonLength = 500;

    /// <summary>Why the receipt was voided (DEC-246); set on its lots as they are removed.</summary>
    public string VoidReason { get; set; }
}

/// <summary>
/// Ledger row. Quantity is positive for receipts, negative for usage, signed for adjustments.
/// Movements are never edited; corrections use reversing adjustments.
/// </summary>
public class StockMovement : FarmEntity
{
    public const int MaxReasonLength = 500;

    public Guid LotId { get; set; }
    public InventoryLot Lot { get; set; }
    public DateTime MovementDateUtc { get; set; }
    public StockMovementType Type { get; set; }
    public decimal Quantity { get; set; }
    /// <summary>The lot's unit cost (receipt price), copied for cost reports.</summary>
    public decimal? UnitCost { get; set; }
    public string Reason { get; set; }

    /// <summary>Usage source, one way only: a chemical application log (or, historically, a preparation log)…</summary>
    public Guid? SourceLogId { get; set; }

    /// <summary>…or a feeding session…</summary>
    public Guid? FeedingSessionId { get; set; }

    /// <summary>
    /// …or a pond preparation entry (DEC-201). Exactly one source per usage movement and its reversals. BatchId is empty
    /// until the round is stocked, then set to the batch stocked from it.
    /// </summary>
    public Guid? PreparationEntryId { get; set; }

    public Guid? BatchId { get; set; }
    /// <summary>For reversing adjustments: the movement being reversed.</summary>
    public Guid? ReversesMovementId { get; set; }
}
