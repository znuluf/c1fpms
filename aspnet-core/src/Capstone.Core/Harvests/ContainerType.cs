using Capstone.Domain;

namespace Capstone.Harvests;

/// <summary>
/// A farm's crate type (banyera, tub, box), used by the crate tally's quick add (DEC-80). "Crate" is the standard word on
/// screens; a crate with no type is just "Crate". The class keeps the name ContainerType. Farm-editable reference
/// data like size grades: deactivate instead of deleting. One active type can be the default.
/// </summary>
public class ContainerType : FarmEntity
{
    public const int MaxNameLength = 40;

    public string Name { get; set; }

    /// <summary>The usual shrimp kg in a full container; prefills the quick add. Optional.</summary>
    public decimal? NominalKg { get; set; }

    /// <summary>
    /// The empty container's weight. When set, crate weights of this type are read with the container on the scale and
    /// the tare is subtracted to give net shrimp kg. Leave empty when the farm weighs shrimp only.
    /// </summary>
    public decimal? TareKg { get; set; }

    public int SortOrder { get; set; }
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; } = true;

    public const int MaxKindLength = 30;

    /// <summary>
    /// What kind of container it is (DEC-181), from the farm's list: Crate (the farm's harvest containers) or Box (what a
    /// customer repacks into), or a kind the farm adds.
    /// </summary>
    public string Kind { get; set; } = DefaultKind;

    public const string DefaultKind = "Crate";

    /// <summary>The customer whose container it is, when it is not the farm's (DEC-181); null for the farm's own.</summary>
    public System.Guid? BuyerId { get; set; }
}
