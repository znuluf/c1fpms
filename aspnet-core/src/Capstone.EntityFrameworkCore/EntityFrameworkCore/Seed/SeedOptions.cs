namespace Capstone.EntityFrameworkCore.Seed;

/// <summary>Seed switches set by Web.Host / Migrator from configuration.</summary>
public static class SeedOptions
{
    /// <summary>Creates the small sample farm (usm-aqua, one closed intensive cycle) for the Codespace FPMS_Dev database. Never enable on the farm server.</summary>
    public static bool SeedSimpleSampleData { get; set; }

    /// <summary>SystemAdmin:InitialPassword. When empty, the development password is used, if allowed.</summary>
    public static string SystemAdminInitialPassword { get; set; }

    /// <summary>
    /// Whether the System Administrator may be created with <see cref="DevelopmentPassword"/> when
    /// SystemAdmin:InitialPassword is empty. Web.Host and the Migrator allow it only in Development or when the sample
    /// farm is seeded; on a farm server a missing password stops the seed instead of creating a known one.
    /// </summary>
    public static bool AllowDevelopmentAdminPassword { get; set; } = true;

    /// <summary>Development password for seeded accounts (documented in docs/dev-accounts.md).</summary>
    public const string DevelopmentPassword = "Fpms@2026";
}
