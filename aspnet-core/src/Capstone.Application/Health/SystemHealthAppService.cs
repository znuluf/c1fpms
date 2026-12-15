using Abp.Application.Services.Dto;
using Abp.Auditing;
using Abp.Authorization;
using Abp.Configuration;
using Abp.Domain.Repositories;
using Abp.Domain.Uow;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Configuration;
using Capstone.Domain;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography.X509Certificates;
using System.Threading.Tasks;

namespace Capstone.Health;

public class BackupRunDto
{
    public long Id { get; set; }
    public BackupKind Kind { get; set; }
    public DateTime StartedAtUtc { get; set; }
    public DateTime? FinishedAtUtc { get; set; }
    public bool Succeeded { get; set; }
    public string FileName { get; set; }
    public long? SizeBytes { get; set; }
    public string Message { get; set; }
    public string Host { get; set; }
}

public class SystemHealthDto
{
    public string AppVersion { get; set; }
    public DateTime BuildDateUtc { get; set; }
    public DateTime ServerTimeUtc { get; set; }
    public string TimeZone { get; set; }
    public double? DatabaseSizeGb { get; set; }
    public double? FreeDiskGb { get; set; }
    public double? FreeDiskPct { get; set; }
    public DateTime? LastFullBackupUtc { get; set; }
    public DateTime? LastLogBackupUtc { get; set; }
    public DateTime? LastIntegrityCheckUtc { get; set; }
    public DateTime? LastRestoreTestUtc { get; set; }
    public DateTime? LastOffsiteCopyUtc { get; set; }
    public DateTime? CertificateExpiresUtc { get; set; }
    public int ErrorsLast24Hours { get; set; }
    public List<HealthAlertDto> Alerts { get; set; } = new();

    /// <summary>DEC-274: whether missed or failed backup jobs raise alerts.</summary>
    public bool BackupChecksEnabled { get; set; }

    /// <summary>DEC-274: whether Farm Owners see the system alert banner.</summary>
    public bool OwnerAlertsEnabled { get; set; }
}

/// <summary>The System Administrator's two alert switches on the health page (DEC-274).</summary>
public class HealthSettingsDto
{
    public bool BackupChecksEnabled { get; set; }
    public bool OwnerAlertsEnabled { get; set; }
}

public class BackupRunsInput : PagedInput
{
    public BackupKind? Kind { get; set; }
    public bool FailedOnly { get; set; }
}

/// <summary>Reads the facts for the health page and the alert banner (AC-26). Host-level: it never reads farm records.</summary>
public class HealthFactsReader : Abp.Dependency.ITransientDependency
{
    private readonly IRepository<BackupRun, long> _runs;
    private readonly IRepository<AuditLog, long> _auditLogs;
    private readonly IDatabaseMetrics _metrics;
    private readonly IUnitOfWorkManager _uow;
    private readonly ISettingManager _settings;

    public HealthFactsReader(IRepository<BackupRun, long> runs, IRepository<AuditLog, long> auditLogs, IDatabaseMetrics metrics, IUnitOfWorkManager uow, ISettingManager settings)
    {
        _runs = runs;
        _auditLogs = auditLogs;
        _metrics = metrics;
        _uow = uow;
        _settings = settings;
    }

    /// <summary>The two host switches (DEC-274), read at application level whoever is signed in.</summary>
    public async Task<HealthSettingsDto> ReadSettingsAsync() => new()
    {
        BackupChecksEnabled = await _settings.GetSettingValueForApplicationAsync<bool>(AppSettingNames.BackupChecksEnabled),
        OwnerAlertsEnabled = await _settings.GetSettingValueForApplicationAsync<bool>(AppSettingNames.OwnerAlertsEnabled),
    };

    public async Task<(HealthFacts Facts, SystemHealthDto Dto)> ReadAsync()
    {
        var now = DateTime.UtcNow;
        var runs = await _runs.GetAll().AsNoTracking().Where(r => r.StartedAtUtc > now.AddDays(-60)).ToListAsync();

        DateTime? LastOk(BackupKind kind) => runs.Where(r => r.Kind == kind && r.Succeeded).Select(r => (DateTime?)(r.FinishedAtUtc ?? r.StartedAtUtc)).Max();

        var latestPerKind = runs.GroupBy(r => r.Kind).Select(g => g.OrderByDescending(r => r.StartedAtUtc).First()).ToList();
        var metrics = await _metrics.GetAsync();

        int errors;
        using (_uow.Current.DisableFilter(AbpDataFilters.MayHaveTenant))
        {
            var since = now.AddHours(-24);
            errors = await _auditLogs.GetAll().AsNoTracking().CountAsync(a => a.ExecutionTime >= since && a.Exception != null);
        }

        var settings = await ReadSettingsAsync();
        var facts = new HealthFacts
        {
            NowUtc = now,
            BackupChecksEnabled = settings.BackupChecksEnabled,
            DatabaseSizeGb = metrics.DataSizeGb,
            FreeDiskPct = metrics.FreeDiskPct,
            LastFullBackupUtc = LastOk(BackupKind.Full),
            LastLogBackupUtc = LastOk(BackupKind.Log),
            LastIntegrityCheckUtc = LastOk(BackupKind.IntegrityCheck),
            LastOffsiteCopyUtc = LastOk(BackupKind.OffsiteCopy),
            LatestRunPerKind = latestPerKind,
            CertificateExpiresUtc = CertificateExpiry(),
            ErrorsLast24Hours = errors,
        };

        var dto = new SystemHealthDto
        {
            AppVersion = AppVersionHelper.Version,
            BuildDateUtc = AppVersionHelper.ReleaseDate.ToUniversalTime(),
            ServerTimeUtc = now,
            TimeZone = FarmClock.DefaultTimeZone,
            DatabaseSizeGb = metrics.DataSizeGb is { } g ? Math.Round(g, 2, MidpointRounding.AwayFromZero) : null,
            FreeDiskGb = metrics.FreeDiskGb is { } d ? Math.Round(d, 1, MidpointRounding.AwayFromZero) : null,
            FreeDiskPct = metrics.FreeDiskPct is { } p ? Math.Round(p, 1, MidpointRounding.AwayFromZero) : null,
            LastFullBackupUtc = facts.LastFullBackupUtc,
            LastLogBackupUtc = facts.LastLogBackupUtc,
            LastIntegrityCheckUtc = facts.LastIntegrityCheckUtc,
            LastRestoreTestUtc = LastOk(BackupKind.RestoreTest),
            LastOffsiteCopyUtc = facts.LastOffsiteCopyUtc,
            CertificateExpiresUtc = facts.CertificateExpiresUtc,
            ErrorsLast24Hours = errors,
            Alerts = HealthEvaluator.Evaluate(facts),
            BackupChecksEnabled = settings.BackupChecksEnabled,
            OwnerAlertsEnabled = settings.OwnerAlertsEnabled,
        };
        return (facts, dto);
    }

    /// <summary>Expiry of the HTTPS certificate named by FPMS_CERT_PATH (and FPMS_CERT_PASSWORD), or null when none is configured here.</summary>
    internal static DateTime? CertificateExpiry()
    {
        try
        {
            var path = Environment.GetEnvironmentVariable("FPMS_CERT_PATH") ?? Environment.GetEnvironmentVariable("Kestrel__Certificates__Default__Path");
            if (string.IsNullOrWhiteSpace(path) || !System.IO.File.Exists(path))
            {
                return null;
            }

            var password = Environment.GetEnvironmentVariable("FPMS_CERT_PASSWORD") ?? Environment.GetEnvironmentVariable("Kestrel__Certificates__Default__Password");
            using var cert = new X509Certificate2(path, password);
            return cert.NotAfter.ToUniversalTime();
        }
        catch (Exception)
        {
            return null;
        }
    }
}

/// <summary>System Administrator health page: version, database, backups, certificate and the AC-26 alerts.</summary>
[AbpAuthorize(PermissionNames.System_Health)]
public class SystemHealthAppService : CapstoneAppServiceBase
{
    private readonly HealthFactsReader _reader;
    private readonly IRepository<BackupRun, long> _runs;

    public SystemHealthAppService(HealthFactsReader reader, IRepository<BackupRun, long> runs)
    {
        _reader = reader;
        _runs = runs;
    }

    public virtual async Task<SystemHealthDto> GetHealth() => (await _reader.ReadAsync()).Dto;

    /// <summary>
    /// Saves the two alert switches (DEC-274). Turning backup checks off silences every backup alert, so the health page then
    /// keeps a standing warning; the change itself is in the audit log like every application service call.
    /// </summary>
    public virtual async Task<HealthSettingsDto> SetSettings(HealthSettingsDto input)
    {
        await SettingManager.ChangeSettingForApplicationAsync(AppSettingNames.BackupChecksEnabled, input.BackupChecksEnabled ? "true" : "false");
        await SettingManager.ChangeSettingForApplicationAsync(AppSettingNames.OwnerAlertsEnabled, input.OwnerAlertsEnabled ? "true" : "false");
        Logger.Info($"System health switches set: backup checks {(input.BackupChecksEnabled ? "on" : "off")}, alerts for Farm Owners {(input.OwnerAlertsEnabled ? "on" : "off")}.");
        return await _reader.ReadSettingsAsync();
    }

    public virtual async Task<PagedResultDto<BackupRunDto>> GetBackupRuns(BackupRunsInput input)
    {
        var query = _runs.GetAll().AsNoTracking()
            .Where(r => !input.Kind.HasValue || r.Kind == input.Kind)
            .Where(r => !input.FailedOnly || !r.Succeeded);
        var sort = SortSpec.Parse(input.Sorting, new[] { "startedAt", "kind", "succeeded", "sizeBytes" }, "startedAt", true);
        var ordered = sort.Key switch
        {
            "kind" => sort.Apply(query, r => r.Kind),
            "succeeded" => sort.Apply(query, r => r.Succeeded),
            "sizeBytes" => sort.Apply(query, r => r.SizeBytes),
            _ => sort.Apply(query, r => r.StartedAtUtc),
        };
        return await ordered.ThenByDescending(r => r.Id).Select(r => new BackupRunDto
        {
            Id = r.Id, Kind = r.Kind, StartedAtUtc = r.StartedAtUtc, FinishedAtUtc = r.FinishedAtUtc, Succeeded = r.Succeeded,
            FileName = r.FileName, SizeBytes = r.SizeBytes, Message = r.Message, Host = r.Host,
        }).ToPageAsync(input);
    }
}

public class HealthBannerDto
{
    /// <summary>True when something needs the System Administrator's attention now (critical alerts only).</summary>
    public bool NeedsAttention { get; set; }

    public string Message { get; set; }

    /// <summary>Critical alert texts. Only the System Administrator receives them; farm Owners get the short message above.</summary>
    public List<string> Details { get; set; } = new();
}

/// <summary>
/// Banner shown to Owners and the System Administrator when a backup has stopped, storage is low or the certificate is about to expire.
/// Owners see only that the System Administrator must act, and only while the System Administrator leaves alerts for Farm Owners on
/// (DEC-274); the technical detail stays on the health page.
/// </summary>
[AbpAuthorize]
public class HealthBannerAppService : CapstoneAppServiceBase
{
    private readonly HealthFactsReader _reader;

    public HealthBannerAppService(HealthFactsReader reader)
    {
        _reader = reader;
    }

    public virtual async Task<HealthBannerDto> Get()
    {
        var isAdmin = await IsGrantedAsync(PermissionNames.System_Health);
        if (!isAdmin && !await IsGrantedAsync(PermissionNames.Dashboard_Full))
        {
            return new HealthBannerDto();
        }

        if (!isAdmin && !(await _reader.ReadSettingsAsync()).OwnerAlertsEnabled)
        {
            return new HealthBannerDto();
        }

        var (_, dto) = await _reader.ReadAsync();
        var critical = dto.Alerts.Where(a => a.Severity == AlertSeverity.Critical).ToList();
        if (critical.Count == 0)
        {
            return new HealthBannerDto();
        }

        return new HealthBannerDto
        {
            NeedsAttention = true,
            Message = isAdmin
                ? $"{critical.Count} system alert{(critical.Count == 1 ? " needs" : "s need")} attention."
                : OwnerMessage(critical.Select(a => a.Code).ToList()),
            Details = isAdmin ? critical.Select(a => a.Message).ToList() : new List<string>(),
        };
    }

    /// <summary>The Owner's one sentence names what needs attention (backups, storage, the certificate), without the detail.</summary>
    public static string OwnerMessage(IReadOnlyCollection<string> codes)
    {
        var parts = new List<string>();
        if (codes.Any(HealthEvaluator.IsBackupAlert))
        {
            parts.Add("backups");
        }

        if (codes.Any(c => c is "DB_SIZE" or "DISK_FREE"))
        {
            parts.Add("storage");
        }

        if (codes.Contains("CERTIFICATE"))
        {
            parts.Add("security certificate");
        }

        if (parts.Count == 0)
        {
            return "The system needs attention. Tell the System Administrator.";
        }

        var what = parts.Count == 1 ? parts[0] : string.Join(", ", parts.Take(parts.Count - 1)) + " and " + parts[^1];
        var verb = parts.Count == 1 && parts[0] != "backups" ? "needs" : "need";
        return $"The system's {what} {verb} attention. Tell the System Administrator.";
    }
}
