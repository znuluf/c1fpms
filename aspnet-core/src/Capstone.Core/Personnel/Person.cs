using Capstone.Domain;
using System;
using System.Linq;

namespace Capstone.Personnel;

/// <summary>
/// Someone who works on the farm (DEC-244): an Owner or Technician who signs in, or a caretaker, harvest helper or guard who
/// never does. A sign-in account is optional and linked through <see cref="UserId"/>. People are never deleted; one who
/// leaves is marked Left and keeps their page.
/// </summary>
public class Person : FarmEntity
{
    public const int MaxNameLength = 64;
    public const int MaxSuffixLength = 10;
    public const int MaxPhoneLength = 20;
    public const int MaxAddressLength = 250;
    public const int MaxPositionLength = 80;
    public const int MaxSchoolLength = 150;
    public const int MaxCourseLength = 120;
    public const int MaxRelationshipLength = 40;
    public const int MaxNotesLength = 1000;

    /// <summary>Under this age a person cannot be recorded as working on the farm (RA 9231: children below 15).</summary>
    public const int MinimumAge = 15;

    /// <summary>Under this age a person may not do hazardous work (RA 9231); the farm is warned, not stopped.</summary>
    public const int AdultAge = 18;

    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] RowVersion { get; set; }

    public string FirstName { get; set; }
    public string MiddleName { get; set; }
    public string LastName { get; set; }
    public string Suffix { get; set; }

    public DateOnly? BirthDate { get; set; }
    public Sex? Sex { get; set; }
    public string Phone { get; set; }
    public string Address { get; set; }

    public string Position { get; set; }
    public DateOnly? HiredOn { get; set; }
    public PersonStatus Status { get; set; } = PersonStatus.Active;
    public DateOnly? LeftOn { get; set; }

    public EducationLevel? EducationLevel { get; set; }
    public string School { get; set; }
    public string Course { get; set; }
    public int? YearFinished { get; set; }
    public bool DidNotFinish { get; set; }

    public string EmergencyName { get; set; }
    public string EmergencyRelationship { get; set; }
    public string EmergencyPhone { get; set; }

    /// <summary>The sign-in account of this person, if they have one. One person per account.</summary>
    public long? UserId { get; set; }

    /// <summary>
    /// Made automatically for a sign-in account that had no person (DEC-248), and not yet filled in by anyone. Linking the
    /// account to the right person removes it; any edit, or a license added, makes it a real profile.
    /// </summary>
    public bool IsPlaceholder { get; set; }

    public string Notes { get; set; }

    public string FullName => string.Join(" ", new[] { FirstName, MiddleName, LastName, Suffix }.Where(p => !string.IsNullOrWhiteSpace(p)).Select(p => p.Trim()));

    /// <summary>
    /// True for a profile nobody has filled in: one marked <see cref="IsPlaceholder"/>, or, for one made automatically before
    /// that flag (DEC-248), one with an account from the start, never changed, and nothing but a name and position.
    /// </summary>
    public bool IsUntouched(bool hasCredentials) =>
        !hasCredentials && (IsPlaceholder || (UserId.HasValue && LastModificationTime == null && BirthDate == null && Sex == null
            && Phone == null && Address == null && HiredOn == null && EducationLevel == null && EmergencyName == null && Notes == null));

    /// <summary>Whole years on the given day, or null without a birthdate.</summary>
    public int? AgeOn(DateOnly day) => AgeOf(BirthDate, day);

    public static int? AgeOf(DateOnly? birthDate, DateOnly day)
    {
        if (!birthDate.HasValue)
        {
            return null;
        }

        var b = birthDate.Value;
        var age = day.Year - b.Year;
        if (day < b.AddYears(age))
        {
            age--;
        }

        return age;
    }
}

public enum Sex
{
    Male = 1,
    Female = 2,
    PreferNotToSay = 3,
}

public enum PersonStatus
{
    Active = 1,
    Left = 2,
}

/// <summary>Highest education attained (DEC-244). Values never change meaning.</summary>
public enum EducationLevel
{
    None = 1,
    Elementary = 2,
    HighSchool = 3,
    SeniorHighSchool = 4,
    Vocational = 5,
    College = 6,
    PostGraduate = 7,
}

/// <summary>
/// A kind of license, certificate or training on the farm's own list (DEC-244), kept under Personnel › Licenses and certificates:
/// "TESDA Aquaculture NC II", "BFAR training on shrimp health". The farm names them; a removed one stays on the people who hold it.
/// </summary>
public class CredentialType : FarmEntity
{
    public const int MaxNameLength = 120;

    /// <summary>A farm's list starts with these; it renames, removes or adds to them.</summary>
    public static readonly string[] Defaults =
    {
        "TESDA Aquaculture NC II", "TESDA Aquaculture (Grow-out Operation) NC II", "TESDA Aquaculture (Hatchery Operation) NC II",
        "PRC license", "BFAR training certificate", "Basic occupational safety and health (OSH) training", "First aid training", "Driver's license",
    };

    public string Name { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

/// <summary>One license, certificate or training a person holds (DEC-244). The number is optional; a scan is kept in the shared documents.</summary>
public class PersonCredential : FarmEntity
{
    public const int MaxNumberLength = 60;
    public const int MaxIssuerLength = 120;
    public const int MaxNotesLength = 500;

    public Guid PersonId { get; set; }

    /// <summary>What it is, from the farm's list. Renaming the list entry renames it here too.</summary>
    public Guid CredentialTypeId { get; set; }

    public CredentialType CredentialType { get; set; }

    public string Number { get; set; }
    public string IssuedBy { get; set; }
    public DateOnly? IssueDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }
    public string Notes { get; set; }

    public bool IsExpiredOn(DateOnly day) => ExpiryDate.HasValue && ExpiryDate.Value < day;
}
