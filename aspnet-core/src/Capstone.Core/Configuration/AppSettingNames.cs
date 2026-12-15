namespace Capstone.Configuration;

public static class AppSettingNames
{
    public const string UiTheme = "App.UiTheme";

    /// <summary>Host (application-level) switch for farm self-registration (Ref 1.1).</summary>
    public const string RegistrationEnabled = "Fpms.Registration.Enabled";

    /// <summary>
    /// Host switch (DEC-274): when off, a missed or failed backup or maintenance job raises no alert. For a server whose
    /// backups are not set up yet, or run by other means. Storage, certificate and error alerts are unaffected.
    /// </summary>
    public const string BackupChecksEnabled = "Fpms.Health.BackupChecksEnabled";

    /// <summary>Host switch (DEC-274): when off, Farm Owners do not see the system alert banner; the System Administrator still does.</summary>
    public const string OwnerAlertsEnabled = "Fpms.Health.OwnerAlertsEnabled";
}
