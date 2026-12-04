using Abp.Dependency;
using Abp.Domain.Repositories;
using Abp.Runtime.Session;
using Capstone.Domain;
using System;
using System.Threading.Tasks;

namespace Capstone.Farms;

/// <summary>Access (cached per consumer) to the signed-in farm's settings (time zone, alert window).</summary>
public class FarmContext : ITransientDependency
{
    private readonly IRepository<FarmProfile, int> _profiles;
    private readonly IRepository<FarmSettings, int> _settings;
    private readonly IAbpSession _session;
    private FarmProfile _profile;
    private FarmSettings _farmSettings;
    private TimeZoneInfo _zone;

    public FarmContext(IRepository<FarmProfile, int> profiles, IRepository<FarmSettings, int> settings, IAbpSession session)
    {
        _profiles = profiles;
        _settings = settings;
        _session = session;
    }

    public int TenantId => _session.TenantId ?? throw FpmsErrors.Rule("This action is available only inside a farm account.");

    public void Invalidate()
    {
        _profile = null;
        _farmSettings = null;
        _zone = null;
    }

    public async Task<FarmProfile> GetProfileAsync()
    {
        var tenantId = TenantId;
        if (_profile == null || _profile.TenantId != tenantId)
        {
            _profile = await _profiles.FirstOrDefaultAsync(p => p.Id == tenantId)
                       ?? new FarmProfile { Id = tenantId, TenantId = tenantId, FarmName = string.Empty };
        }

        return _profile;
    }

    public async Task<FarmSettings> GetSettingsAsync()
    {
        var tenantId = TenantId;
        if (_farmSettings == null || _farmSettings.TenantId != tenantId)
        {
            _farmSettings = await _settings.FirstOrDefaultAsync(x => x.Id == tenantId);
            if (_farmSettings == null)
            {
                // Compatibility fallback for existing installations before settings are provisioned separately.
                var profile = await GetProfileAsync();
                _farmSettings = new FarmSettings
                {
                    Id = tenantId, TenantId = tenantId, TimeZone = profile.TimeZone,
                    DocumentExpiryAlertDays = profile.DocumentExpiryAlertDays, FarmingSystem = profile.FarmingSystem,
                    DateOrder = profile.DateOrder, Use24HourTime = profile.Use24HourTime,
                    FeedingTimes = profile.FeedingTimes, WaterScheduleJson = profile.WaterQualityDaily ? WaterSchedule.CoreDailyJson : "[]",
                };
            }
        }
        return _farmSettings;
    }

    public async Task<TimeZoneInfo> GetTimeZoneAsync()
    {
        if (_zone == null) _zone = FarmClock.Resolve((await GetSettingsAsync()).TimeZone);
        return _zone;
    }

    /// <summary>The farm's usual feeding times in order (DEC-61); the count is the number of feedings a day.</summary>
    public async Task<System.Collections.Generic.List<string>> GetFeedingTimesAsync() =>
        Capstone.Production.FeedingSchedule.Times((await GetSettingsAsync()).FeedingTimes);

    /// <summary>Which water-quality parameters are due and how often (DEC-195); empty when none is scheduled.</summary>
    /// <summary>
    /// The feedings whose tray check is expected (DEC-197): every feeding, including one logged beyond the schedule, when
    /// the farm checks trays after every feeding; none otherwise.
    /// </summary>
    public async Task<System.Collections.Generic.List<int>> GetTrayCheckFeedingsAsync() =>
        (await GetSettingsAsync()).TrayCheckEveryFeeding
            ? System.Linq.Enumerable.ToList(System.Linq.Enumerable.Range(1, Capstone.Production.FeedingSchedule.MaxFeedingsPerDay))
            : new System.Collections.Generic.List<int>();

    public async Task<System.Collections.Generic.List<WaterScheduleItem>> GetWaterScheduleAsync() => WaterSchedule.Read((await GetSettingsAsync()).WaterScheduleJson);

    /// <summary>Whether the farm grades harvests by size (DEC-100).</summary>

    public async Task<DateOnly> GetTodayAsync() => FarmClock.Today(await GetTimeZoneAsync());

    public async Task<DateOnly> ToLocalDateAsync(DateTime utc) => FarmClock.LocalDate(utc, await GetTimeZoneAsync());
}
