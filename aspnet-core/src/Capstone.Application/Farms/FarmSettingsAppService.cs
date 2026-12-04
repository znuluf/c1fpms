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

public class BaseAbwPricingSchemeDto
{
    public Guid Id { get; set; }
    [Required, StringLength(60)] public string Name { get; set; }
    public decimal BasePricePerKg { get; set; }
    public decimal BaseAbwG { get; set; }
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
    /// <summary>The feedings whose tray check is expected (DEC-197), feeding numbers in the schedule. Empty: optional.</summary>
    public List<int> TrayCheckFeedings { get; set; } = new();
    /// <summary>The unit harvest weights are entered and shown in (DEC-195).</summary>
    public HarvestWeightUnit HarvestWeightUnit { get; set; } = HarvestWeightUnit.Kg;
    /// <summary>Read only: the parameters the schedule can name.</summary>
    public List<WaterParameterOptionDto> WaterParameters { get; set; } = new();
    [Range(typeof(decimal), "0.1", "60")] public decimal? DefaultHarvestTargetAbwG { get; set; }
    [Range(1, 180)] public int DefaultMaxCultureDays { get; set; } = 90;
    public List<BaseAbwPricingSchemeDto> BaseAbwPricingSchemes { get; set; } = new();
}

/// <summary>Operational defaults and display preferences, separate from farm identity and contact details.</summary>
[AbpAuthorize(PermissionNames.FarmSettings)]
public class FarmSettingsAppService : CapstoneAppServiceBase
{
    private readonly IRepository<FarmSettings, int> _settings;
    private readonly IRepository<ParameterDefinition, string> _parameters;

    public FarmSettingsAppService(IRepository<FarmSettings, int> settings, IRepository<ParameterDefinition, string> parameters)
    {
        _settings = settings;
        _parameters = parameters;
    }

    public virtual async Task<FarmSettingsDto> Get()
    {
        // Read the persisted row directly. FarmContext intentionally caches its fallback settings
        // for the lifetime of a consumer; after the first settings row is created, that cached
        // fallback can otherwise hide the newly persisted Base ABW schemes in this request scope.
        var saved = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId);
        var dto = Map(saved ?? await Farm.GetSettingsAsync());
        dto.WaterParameters = await _parameters.GetAll().AsNoTracking().Where(p => p.IsActive).OrderBy(p => p.SortOrder)
            .Select(p => new WaterParameterOptionDto { Code = p.Id, Name = p.Name, Unit = p.UnitCode, GuidanceFrequency = p.GuidanceFrequency }).ToListAsync();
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
        var schemes = input.BaseAbwPricingSchemes ?? new List<BaseAbwPricingSchemeDto>();
        if (schemes.Count > 20) throw new UserFriendlyException("A farm can configure up to 20 Base ABW pricing schemes.");
        if (schemes.Any(x => x.Id == Guid.Empty || string.IsNullOrWhiteSpace(x.Name) || x.Name.Trim().Length > 60
            || x.BasePricePerKg < 0 || x.BasePricePerKg > 100000000m || x.BasePricePerKg != Math.Round(x.BasePricePerKg, 2)
            || x.BaseAbwG < 0.01m || x.BaseAbwG > 60 || x.BaseAbwG != Math.Round(x.BaseAbwG, 2)
            || x.StepPerG < 0 || x.StepPerG > 1000000m || x.StepPerG != Math.Round(x.StepPerG, 2)))
            throw new UserFriendlyException("Check each Base ABW scheme: prices and adjustments must be 0 to 2 decimal places, and the base ABW must be 0.01 to 60 g with 2 decimal places at most.");
        if (schemes.Select(x => x.Id).Distinct().Count() != schemes.Count
            || schemes.Select(x => x.Name.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).Count() != schemes.Count)
            throw new UserFriendlyException("Base ABW scheme IDs and names must be unique.");
        foreach (var scheme in schemes) scheme.Name = scheme.Name.Trim();

        var parsedTimes = FeedingSchedule.Parse(input.FeedingTimes);
        var feedingTimes = FeedingSchedule.Format(parsedTimes);
        var trays = input.TrayCheckFeedings ?? new List<int>();
        if (trays.Any(n => n < 1 || n > parsedTimes.Count))
            throw new UserFriendlyException("A tray check is set for a feeding that is not in the feeding schedule. Choose the feedings again.");

        if (!Enum.IsDefined(input.HarvestWeightUnit)) throw new UserFriendlyException("Choose kg or tonnes for harvest weights.");
        var schedule = input.WaterSchedule ?? new List<WaterScheduleItemDto>();
        var known = (await _parameters.GetAll().AsNoTracking().Where(p => p.IsActive).Select(p => p.Id).ToListAsync()).ToHashSet();
        if (schedule.Any(i => !known.Contains(i.Code)))
            throw new UserFriendlyException("The water schedule names a parameter that is not in use. Reload the page and choose again.");
        if (schedule.Select(i => i.Code).Distinct().Count() != schedule.Count)
            throw new UserFriendlyException("Each water parameter can be scheduled once.");
        if (schedule.Any(i => !WaterSchedule.IsValid(i.Times, i.PeriodDays)))
            throw new UserFriendlyException($"Check the water test schedule: a parameter is tested 1 to {WaterSchedule.MaxTimesPerDay} times a day, or at most once a day over a week or longer.");

        var tenantId = Farm.TenantId;
        var s = await _settings.FirstOrDefaultAsync(x => x.Id == tenantId);
        if (s == null)
        {
            var previous = await Farm.GetSettingsAsync();
            s = new FarmSettings
            {
                Id = tenantId, TenantId = tenantId, TimeZone = previous.TimeZone,
                DocumentExpiryAlertDays = previous.DocumentExpiryAlertDays, UnsoldFollowUpDays = previous.UnsoldFollowUpDays, FarmingSystem = previous.FarmingSystem,
                DateOrder = previous.DateOrder, Use24HourTime = previous.Use24HourTime,
                FeedingTimes = previous.FeedingTimes, TrayCheckFeedings = previous.TrayCheckFeedings, WaterScheduleJson = previous.WaterScheduleJson, HarvestWeightUnit = previous.HarvestWeightUnit,
                DefaultHarvestTargetAbwG = previous.DefaultHarvestTargetAbwG, DefaultMaxCultureDays = previous.DefaultMaxCultureDays,
                BaseAbwPricingSchemesJson = previous.BaseAbwPricingSchemesJson,
                InventoryItemTypesJson = previous.InventoryItemTypesJson,
                ContainerKindsJson = previous.ContainerKindsJson,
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
        s.WaterScheduleJson = WaterSchedule.Write(schedule.Select(i => new WaterScheduleItem { Code = i.Code, Times = i.Times, PeriodDays = i.PeriodDays }));
        s.HarvestWeightUnit = input.HarvestWeightUnit;
        s.TrayCheckFeedings = string.Join(",", trays.Distinct().OrderBy(n => n));
        s.DefaultHarvestTargetAbwG = input.DefaultHarvestTargetAbwG;
        s.DefaultMaxCultureDays = input.DefaultMaxCultureDays;
        s.BaseAbwPricingSchemesJson = JsonSerializer.Serialize(schemes);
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
        TrayCheckFeedings = FeedingSchedule.ParseTrayChecks(s.TrayCheckFeedings, FeedingSchedule.Times(s.FeedingTimes).Count),
        DefaultHarvestTargetAbwG = s.DefaultHarvestTargetAbwG,
        DefaultMaxCultureDays = s.DefaultMaxCultureDays,
        BaseAbwPricingSchemes = ReadSchemes(s.BaseAbwPricingSchemesJson),
    };

    private static List<BaseAbwPricingSchemeDto> ReadSchemes(string json)
    {
        try { return JsonSerializer.Deserialize<List<BaseAbwPricingSchemeDto>>(json ?? "[]") ?? new(); }
        catch (JsonException) { return new(); }
    }
}
