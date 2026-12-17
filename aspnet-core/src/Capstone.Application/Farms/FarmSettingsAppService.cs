using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Production;
using Capstone.Domain;
using Capstone.Ponds;
using Capstone.ReferenceData;
using Microsoft.EntityFrameworkCore;
using System;
using System.ComponentModel.DataAnnotations;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;

namespace Capstone.Farms;

/// <summary>
/// A Base-[grams] price the farm uses with its customers (DEC-210), e.g. Base-15: ₱280 per kg for 15 g shrimp, plus ₱10 per kg
/// for each gram above. Known by its grams ("Base-15"); the optional label tells two Base-15 prices apart.
/// </summary>
public class BaseGramsPriceDto
{
    public Guid Id { get; set; }

    /// <summary>Optional, e.g. "Processor" or "Wet season"; shown after "Base-15".</summary>
    [StringLength(60)] public string Name { get; set; }
    public decimal BasePricePerKg { get; set; }
    public decimal BaseGrams { get; set; }
    public decimal StepPerG { get; set; }
    public bool IsActive { get; set; } = true;
}

/// <summary>One scheduled water-quality parameter (DEC-195, DEC-196): so many readings in each period of days from stocking.</summary>
public class WaterScheduleItemDto
{
    [Required, StringLength(20)] public string Code { get; set; }
    public int Times { get; set; } = 1;
    public int PeriodDays { get; set; } = 1;
}

/// <summary>A water-quality parameter the schedule can name, with the reference's suggested frequency.</summary>
public class WaterParameterOptionDto
{
    public string Code { get; set; }
    public string Name { get; set; }
    public string Unit { get; set; }
    public string GuidanceFrequency { get; set; }
}

public class FarmSettingsDto
{
    public string RowVersion { get; set; }
    [Required, StringLength(64)] public string TimeZone { get; set; }
    [Range(1, 365)] public int DocumentExpiryAlertDays { get; set; }
    [Range(1, 60, ErrorMessage = "The unsold shrimp follow-up must be 1 to 60 days.")] public int UnsoldFollowUpDays { get; set; } = 7;
    public FarmingSystem FarmingSystem { get; set; } = FarmingSystem.SemiIntensive;
    public FarmDateOrder DateOrder { get; set; } = FarmDateOrder.MonthFirst;
    public bool Use24HourTime { get; set; }
    [StringLength(FeedingSchedule.MaxTimesLength)] public string FeedingTimes { get; set; }
    /// <summary>Which water-quality parameters are measured and how often (DEC-195). Empty: none is due.</summary>
    public List<WaterScheduleItemDto> WaterSchedule { get; set; } = new();
    /// <summary>The farm checks trays after every feeding (DEC-197); off: tray checks are optional.</summary>
    public bool TrayCheckEveryFeeding { get; set; }
    /// <summary>The unit harvest weights are entered and shown in (DEC-195).</summary>
    public HarvestWeightUnit HarvestWeightUnit { get; set; } = HarvestWeightUnit.Kg;
    /// <summary>
    /// Also give the batches still in culture the new feeding times, tray check and water schedule from tomorrow
    /// (DEC-198). Off: only batches stocked from now on follow them.
    /// </summary>
    public bool ApplyToRunningBatches { get; set; }
    /// <summary>Read only: how many batches are in culture, for the option above.</summary>
    public int RunningBatchCount { get; set; }
    /// <summary>Read only: the parameters the schedule can name.</summary>
    public List<WaterParameterOptionDto> WaterParameters { get; set; } = new();
    [Range(typeof(decimal), "0.1", "60")] public decimal? DefaultHarvestTargetAbwG { get; set; }
    [Range(1, 180)] public int DefaultMaxCultureDays { get; set; } = 90;
    public List<BaseGramsPriceDto> BaseGramsPrices { get; set; } = new();
}

/// <summary>Operational defaults and display preferences, separate from farm identity and contact details.</summary>
[AbpAuthorize(PermissionNames.FarmSettings)]
public class FarmSettingsAppService : CapstoneAppServiceBase
{
    private readonly IRepository<FarmSettings, int> _settings;
    private readonly IRepository<PondBatch, Guid> _batches;
    private readonly CulturePlanService _plans;

    public FarmSettingsAppService(IRepository<FarmSettings, int> settings, IRepository<PondBatch, Guid> batches, CulturePlanService plans)
    {
        _settings = settings;
        _batches = batches;
        _plans = plans;
    }

    public virtual async Task<FarmSettingsDto> Get()
    {
        // Read the persisted row directly. FarmContext intentionally caches its fallback settings
        // for the lifetime of a consumer; after the first settings row is created, that cached
        // fallback can otherwise hide the newly persisted Base-[grams] prices in this request scope.
        var saved = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId);
        var dto = Map(saved ?? await Farm.GetSettingsAsync());
        dto.WaterParameters = await _plans.ParametersAsync();
        dto.RunningBatchCount = await _batches.CountAsync(b => b.Status == BatchStatus.Stocked);
        return dto;
    }

    [AbpAuthorize(PermissionNames.FarmSettings_Edit)]
    public virtual async Task Update(FarmSettingsDto input)
    {
        try { TimeZoneInfo.FindSystemTimeZoneById(input.TimeZone); }
        catch (Exception) when (input.TimeZone != FarmClock.DefaultTimeZone)
        { throw new UserFriendlyException($"Unknown time zone '{input.TimeZone}'. Use an IANA name such as Asia/Manila."); }

        if (!Enum.IsDefined(input.FarmingSystem)) throw new UserFriendlyException("Choose a valid farming system.");
        if (!Enum.IsDefined(input.DateOrder)) throw new UserFriendlyException("Choose a valid date display order.");
        if (input.DefaultHarvestTargetAbwG is < 0.1m or > 60m) throw new UserFriendlyException("The target harvest ABW must be between 0.1 and 60 grams.");
        if (input.DefaultMaxCultureDays is < 1 or > 180) throw new UserFriendlyException("The maximum culture duration must be 1 to 180 days.");
        var schemes = input.BaseGramsPrices ?? new List<BaseGramsPriceDto>();
        if (schemes.Count > 20) throw new UserFriendlyException("A farm can keep up to 20 Base-[grams] prices.");
        if (schemes.Any(x => x.Id == Guid.Empty || (x.Name?.Trim().Length ?? 0) > 60
            || x.BasePricePerKg < 0 || x.BasePricePerKg > 100000000m || x.BasePricePerKg != Math.Round(x.BasePricePerKg, 2)
            || x.BaseGrams < 0.01m || x.BaseGrams > 60 || x.BaseGrams != Math.Round(x.BaseGrams, 2)
            || x.StepPerG < 0 || x.StepPerG > 1000000m || x.StepPerG != Math.Round(x.StepPerG, 2)))
            throw new UserFriendlyException("Check each Base-[grams] price: the grams must be 0.01 to 60, and the prices up to 2 decimal places.");
        foreach (var scheme in schemes) scheme.Name = string.IsNullOrWhiteSpace(scheme.Name) ? null : Capstone.Domain.NameText.Tidy(scheme.Name);
        if (schemes.Select(x => x.Id).Distinct().Count() != schemes.Count)
            throw new UserFriendlyException("Each Base-[grams] price must be saved once. Reload the page and try again.");
        // DEC-210: two prices at the same grams need labels that tell them apart; the same terms twice are one price.
        if (schemes.GroupBy(x => (x.BaseGrams, (x.Name ?? string.Empty).ToUpperInvariant())).Any(g => g.Count() > 1))
            throw new UserFriendlyException("Two Base-[grams] prices have the same grams and label. Give one a label, for example the customer it is for, or remove it.");

        var feedingTimes = FeedingSchedule.Format(FeedingSchedule.Parse(input.FeedingTimes));

        if (!Enum.IsDefined(input.HarvestWeightUnit)) throw new UserFriendlyException("Choose kg or tonnes for harvest weights.");
        var schedule = await _plans.CheckScheduleAsync(input.WaterSchedule);

        var tenantId = Farm.TenantId;
        var s = await _settings.FirstOrDefaultAsync(x => x.Id == tenantId);
        var pastPlan = CulturePlan.From(s ?? await Farm.GetSettingsAsync());
        if (s == null)
        {
            var previous = await Farm.GetSettingsAsync();
            s = new FarmSettings
            {
                Id = tenantId, TenantId = tenantId, TimeZone = previous.TimeZone,
                DocumentExpiryAlertDays = previous.DocumentExpiryAlertDays, UnsoldFollowUpDays = previous.UnsoldFollowUpDays, FarmingSystem = previous.FarmingSystem,
                DateOrder = previous.DateOrder, Use24HourTime = previous.Use24HourTime,
                FeedingTimes = previous.FeedingTimes, TrayCheckEveryFeeding = previous.TrayCheckEveryFeeding, WaterScheduleJson = previous.WaterScheduleJson, HarvestWeightUnit = previous.HarvestWeightUnit,
                DefaultHarvestTargetAbwG = previous.DefaultHarvestTargetAbwG, DefaultMaxCultureDays = previous.DefaultMaxCultureDays,
                BaseGramsPricesJson = previous.BaseGramsPricesJson,
                InventoryItemTypesJson = previous.InventoryItemTypesJson,
                PackageUnitsJson = previous.PackageUnitsJson,
                HarvestContainersJson = previous.HarvestContainersJson,
            };
            await _settings.InsertAsync(s);
        }
        else
        {
            Production.Concurrency.Check(s.RowVersion, input.RowVersion);
        }

        s.TimeZone = input.TimeZone;
        s.DocumentExpiryAlertDays = input.DocumentExpiryAlertDays;
        s.UnsoldFollowUpDays = input.UnsoldFollowUpDays;
        s.FarmingSystem = input.FarmingSystem;
        s.DateOrder = input.DateOrder;
        s.Use24HourTime = input.Use24HourTime;
        s.FeedingTimes = feedingTimes;
        s.WaterScheduleJson = WaterSchedule.Write(schedule);
        s.HarvestWeightUnit = input.HarvestWeightUnit;
        s.TrayCheckEveryFeeding = input.TrayCheckEveryFeeding;
        s.DefaultHarvestTargetAbwG = input.DefaultHarvestTargetAbwG;
        s.DefaultMaxCultureDays = input.DefaultMaxCultureDays;
        s.BaseGramsPricesJson = JsonSerializer.Serialize(schemes);

        // DEC-198: batches in culture keep their own plan unless the owner asks to change it from tomorrow.
        var newPlan = CulturePlan.From(s);
        if (!newPlan.SameAs(pastPlan))
        {
            await _plans.KeepPastPlansAsync(_batches.GetAll(), pastPlan);
            await CurrentUnitOfWork.SaveChangesAsync();
        }

        if (input.ApplyToRunningBatches)
        {
            var plan = CulturePlan.From(s);
            var tomorrow = FarmClock.Today(FarmClock.Resolve(s.TimeZone)).AddDays(1);
            foreach (var batch in await _batches.GetAll().Where(b => b.Status == BatchStatus.Stocked).ToListAsync())
            {
                await _plans.ChangeAsync(batch, tomorrow, plan, "Farm settings changed", pastPlan);
            }
        }
    }

    private static FarmSettingsDto Map(FarmSettings s) => new()
    {
        RowVersion = Production.Concurrency.Encode(s.RowVersion),
        TimeZone = s.TimeZone,
        DocumentExpiryAlertDays = s.DocumentExpiryAlertDays,
        UnsoldFollowUpDays = s.UnsoldFollowUpDays,
        FarmingSystem = s.FarmingSystem,
        DateOrder = s.DateOrder,
        Use24HourTime = s.Use24HourTime,
        FeedingTimes = FeedingSchedule.Format(FeedingSchedule.Times(s.FeedingTimes)),
        WaterSchedule = WaterSchedule.Read(s.WaterScheduleJson).Select(i => new WaterScheduleItemDto { Code = i.Code, Times = i.Times, PeriodDays = i.PeriodDays }).ToList(),
        HarvestWeightUnit = s.HarvestWeightUnit,
        TrayCheckEveryFeeding = s.TrayCheckEveryFeeding,
        DefaultHarvestTargetAbwG = s.DefaultHarvestTargetAbwG,
        DefaultMaxCultureDays = s.DefaultMaxCultureDays,
        BaseGramsPrices = ReadSchemes(s.BaseGramsPricesJson),
    };

    private static List<BaseGramsPriceDto> ReadSchemes(string json)
    {
        try { return JsonSerializer.Deserialize<List<BaseGramsPriceDto>>(json ?? "[]") ?? new(); }
        catch (JsonException) { return new(); }
    }
}
