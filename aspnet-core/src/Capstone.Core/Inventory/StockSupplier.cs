using Capstone.Domain;
using System;

namespace Capstone.Inventory;

/// <summary>
/// A supplier of feed or pond stock (DEC-247), kept on Inventory's Suppliers tab. Receipts name one; a name typed on a
/// receipt that the farm has not used before becomes a new supplier. Never deleted, and always offered on new receipts.
/// </summary>
public class StockSupplier : FarmEntity
{
    public const int MaxNameLength = 150;
    public const int MaxShortLength = 100;
    public const int MaxAddressLength = 300;
    public const int MaxNotesLength = 1000;

    public string Name { get; set; }
    public string ContactPerson { get; set; }
    public string Phone { get; set; }
    public string Address { get; set; }

    /// <summary>Terms, delivery days, what they usually carry.</summary>
    public string Notes { get; set; }
}
