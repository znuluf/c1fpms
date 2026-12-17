using Abp.Domain.Entities.Auditing;
using Capstone.Production;
using Capstone.Ponds;
using Capstone.Domain;

namespace Capstone.Farms;

/// <summary>Operational and display preferences for one farm. Id and TenantId are the owning farm's tenant ID.</summary>
public class FarmSettings : AuditedEntity<int>, Abp.Domain.Entities.IMustHaveTenant
{
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] RowVersion { get; set; }

    public int TenantId { get; set; }
    public string TimeZone { get; set; } = FarmClock.DefaultTimeZone;
    public int DocumentExpiryAlertDays { get; set; } = 30;

    /// <summary>
    /// Days after a harvest when shrimp still unsold are followed up (DEC-140). 7 is a starting value the partner farm still
    /// has to confirm; the farm's own period replaces it.
    /// </summary>
    public int UnsoldFollowUpDays { get; set; } = 7;
    public FarmingSystem FarmingSystem { get; set; } = FarmingSystem.Intensive;
    public FarmDateOrder DateOrder { get; set; } = FarmDateOrder.MonthFirst;
    public bool Use24HourTime { get; set; }
    public string FeedingTimes { get; set; } = FeedingSchedule.DefaultTimes;
    /// <summary>
    /// Which water-quality parameters the farm measures and how often (DEC-195): a JSON list of WaterScheduleItem.
    /// Empty: water is tested when needed, and a day without a reading is never a gap.
    /// </summary>
    public string WaterScheduleJson { get; set; } = "[]";

    /// <summary>
    /// The farm feeds by tray and checks the trays after every feeding (DEC-197): a feeding fed without a tray check is a
    /// gap. Off: tray checks are optional and never a gap.
    /// </summary>
    public bool TrayCheckEveryFeeding { get; set; }

    /// <summary>The unit harvest weights are entered and shown in (DEC-195); stored weights stay in kg.</summary>
    public HarvestWeightUnit HarvestWeightUnit { get; set; } = HarvestWeightUnit.Kg;

    /// <summary>Default target harvest average body weight (grams); null means no farm default is configured.</summary>
    public decimal? DefaultHarvestTargetAbwG { get; set; }

    /// <summary>Default maximum culture duration in days; this is a time limit, not a minimum harvest age.</summary>
    public int DefaultMaxCultureDays { get; set; } = 90;

    /// <summary>Farm-wide Base-[grams] prices (DEC-210). Sale lines snapshot the selected terms.</summary>
    public string BaseGramsPricesJson { get; set; } = "[]";

    /// <summary>
    /// The farm's item types per inventory category (DEC-179), offered as the Type of an item: a JSON list of
    /// { Category, Name }. Only the feed types start filled in; the farm adds its own for every other category.
    /// </summary>
    public string InventoryItemTypesJson { get; set; } = DefaultInventoryItemTypesJson;

    /// <summary>
    /// The package units the farm buys stock in (DEC-225), offered as an item's package unit: a JSON list of lower-case
    /// names with no duplicates. Starts with the ten common ones.
    /// </summary>
    public string PackageUnitsJson { get; set; } = DefaultPackageUnitsJson;

    public const string DefaultPackageUnitsJson =
        "[\"sack\",\"pack\",\"container\",\"bag\",\"pouch\",\"bottle\",\"jug\",\"bucket\",\"drum\",\"box\"]";

    /// <summary>
    /// DEC-278: the kinds of harvest container the farm weighs in, offered on the harvest form: a JSON list of names with no
    /// duplicates. A name typed on a harvest is added to it. Starts with four common ones.
    /// </summary>
    public string HarvestContainersJson { get; set; } = DefaultHarvestContainersJson;

    public const string DefaultHarvestContainersJson = "[\"Banyera\",\"Crate\",\"Tub\",\"Styro box\"]";

    /// <summary>Starter, grower and finisher: the one set of types every shrimp farm's feed has.</summary>
    public const string DefaultInventoryItemTypesJson =
        "[{\"Category\":1,\"Name\":\"Starter\"},{\"Category\":1,\"Name\":\"Grower\"},{\"Category\":1,\"Name\":\"Finisher\"}]";

}
