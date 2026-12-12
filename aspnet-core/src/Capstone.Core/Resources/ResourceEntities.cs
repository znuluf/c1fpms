using Capstone.Domain;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Capstone.Resources;

public enum AccreditationStatus { Accredited = 1, Pending = 2, NotAccredited = 3, Unknown = 4 }

/// <summary>
/// Health and Other are kept for older records; the farm now records only BFAR accreditation (DEC-161), one row per
/// accreditation number, as on BFAR's list of accredited hatcheries. A renewal is a new row.
/// </summary>
public enum CertificateType { Health = 1, Other = 2, BfarAccreditation = 3 }

public enum CustomerType { Individual = 1, Company = 2 }

/// <summary>Hatchery profile (Ref 3.1). Certificates are kept over time in <see cref="HatcheryCertificate"/>.</summary>
public class HatcherySource : FarmEntity
{
    public const int MaxNameLength = 150;
    public const int MaxAddressLength = 300;
    public const int MaxShortLength = 100;
    public const int MinShortCodeLength = 2;
    public const int MaxShortCodeLength = 6;
    public const int MaxEmailLength = 256;

    public string Name { get; set; }

    /// <summary>2–6 capital letters, unique per farm; used in cycle codes and reports (e.g. "SHI").</summary>
    public string ShortCode { get; set; }

    public string Address { get; set; }
    public string ContactPerson { get; set; }
    public string Phone { get; set; }

    /// <summary>Optional e-mail address of the hatchery's office (DEC-239).</summary>
    public string Email { get; set; }

    public string BfarAccreditationNo { get; set; }
    public AccreditationStatus AccreditationStatus { get; set; } = AccreditationStatus.Unknown;

    /// <summary>
    /// Snapshot text stored on a batch at stocking (AC-08): the BFAR accreditation that applied that day (DEC-161), and a
    /// health certificate only when an older record has one.
    /// </summary>
    public string DescribeCertification(HatcheryCertificate healthCertificate, DateOnly onDate) => DescribeCertification(null, healthCertificate, onDate);

    public string DescribeCertification(HatcheryCertificate accreditation, HatcheryCertificate healthCertificate, DateOnly onDate)
    {
        string bfar;
        if (accreditation != null)
        {
            bfar = accreditation.IsExpiredOn(onDate)
                ? $"BFAR accreditation {accreditation.CertificateNo} EXPIRED {accreditation.ExpiryDate:MMM d, yyyy}"
                : $"BFAR accredited {accreditation.CertificateNo}" + (accreditation.ExpiryDate.HasValue ? $" valid to {accreditation.ExpiryDate:MMM d, yyyy}" : string.Empty);
        }
        else
        {
            var no = string.IsNullOrWhiteSpace(BfarAccreditationNo) ? string.Empty : $" ({BfarAccreditationNo})";
            bfar = $"BFAR {AccreditationStatus}{no}";
        }

        if (healthCertificate == null)
        {
            return bfar;
        }

        var cert = healthCertificate.IsExpiredOn(onDate)
            ? $"health certificate {healthCertificate.CertificateNo} EXPIRED {healthCertificate.ExpiryDate:MMM d, yyyy}"
            : $"health certificate {healthCertificate.CertificateNo}" + (healthCertificate.ExpiryDate.HasValue ? $" valid to {healthCertificate.ExpiryDate:MMM d, yyyy}" : string.Empty);
        return $"{bfar}; {cert}";
    }
}

/// <summary>Hatchery certificate history (spec Section 5): every certificate is kept; the current one is the latest unexpired.</summary>
public class HatcheryCertificate : FarmEntity
{
    public const int MaxNumberLength = 100;
    public const int MaxNotesLength = 500;

    public Guid HatcheryId { get; set; }
    public CertificateType CertificateType { get; set; } = CertificateType.Health;
    public string CertificateNo { get; set; }

    /// <summary>When the certificate was issued, as printed on it (DEC-239). Optional.</summary>
    public DateOnly? IssueDate { get; set; }

    public DateOnly? ExpiryDate { get; set; }

    /// <summary>Optional note, e.g. where the paper copy is kept (DEC-239).</summary>
    public string Notes { get; set; }

    public bool IsExpiredOn(DateOnly date) => ExpiryDate.HasValue && ExpiryDate.Value < date;

    /// <summary>
    /// The health certificate that applies on a date: the latest one issued by then that is not expired;
    /// if all have expired, the latest one (so an expired certificate is reported, not hidden). Null if none.
    /// </summary>
    public static HatcheryCertificate CurrentHealthCertificate(IEnumerable<HatcheryCertificate> certificates, DateOnly onDate) =>
        Current(certificates, CertificateType.Health, onDate);

    /// <summary>The BFAR accreditation that applies on a date (DEC-161), by the same rule as the health certificate.</summary>
    public static HatcheryCertificate CurrentAccreditation(IEnumerable<HatcheryCertificate> certificates, DateOnly onDate) =>
        Current(certificates, CertificateType.BfarAccreditation, onDate);

    public static HatcheryCertificate Current(IEnumerable<HatcheryCertificate> certificates, CertificateType type, DateOnly onDate)
    {
        var health = certificates
            .Where(c => c.CertificateType == type)
            .OrderByDescending(c => c.ExpiryDate ?? DateOnly.MaxValue)
            .ThenByDescending(c => c.CreationTime)
            .ToList();
        return health.FirstOrDefault(c => !c.IsExpiredOn(onDate)) ?? health.FirstOrDefault();
    }
}

/// <summary>Customer registry (Ref 7.2): an individual or a company.</summary>
public class Customer : FarmEntity
{
    public const int MaxNameLength = 150;
    public const int MaxAddressLength = 300;
    public const int MaxShortLength = 100;
    public const int MaxEmailLength = 256;

    public CustomerType CustomerType { get; set; } = CustomerType.Company;

    /// <summary>The person's full name (Individual) or the company name (Company).</summary>
    public string Name { get; set; }

    /// <summary>Company customers only.</summary>
    public string ContactPerson { get; set; }

    public string Phone { get; set; }

    /// <summary>Optional contact email (DEC-223). Stored only: the app sends no email.</summary>
    public string Email { get; set; }

    public string Address { get; set; }
    public bool IsActive { get; set; } = true;

    /// <summary>
    /// DEC-267: the Base-[grams] price from Farm settings a new sale for this customer starts with (its id there), e.g.
    /// Processing plant for the processor. Empty: the last terms used with the customer, else the farm's first price.
    /// </summary>
    public Guid? DefaultPriceTermsId { get; set; }

    /// <summary>Individual customers only: when the Owner confirmed the customer was told their details are kept for sales records.</summary>
    public DateTime? PrivacyNoticeAcknowledgedAtUtc { get; set; }
}

/// <summary>Short-code rules for hatcheries (spec Section 2 naming table).</summary>
public static class HatcheryNaming
{
    /// <summary>Initials of the words in the name, at least two letters: "Sarangani Hatchery Inc" → "SHI", "Ilocos" → "IL".</summary>
    public static string SuggestShortCode(string name)
    {
        var text = name ?? string.Empty;
        var initials = new List<char>();
        for (var i = 0; i < text.Length; i++)
        {
            if (char.IsAsciiLetter(text[i]) && (i == 0 || " (-/".Contains(text[i - 1])))
            {
                initials.Add(char.ToUpperInvariant(text[i]));
            }
        }

        var code = new string(initials.Take(HatcherySource.MaxShortCodeLength).ToArray());
        if (code.Length < HatcherySource.MinShortCodeLength)
        {
            var letters = new string(text.Where(char.IsAsciiLetter).Select(char.ToUpperInvariant).ToArray());
            code = letters.Length >= HatcherySource.MinShortCodeLength ? letters[..HatcherySource.MinShortCodeLength] : (letters + "XX")[..HatcherySource.MinShortCodeLength];
        }

        return code;
    }

    public static bool IsValidShortCode(string code) =>
        !string.IsNullOrEmpty(code) && code.Length is >= HatcherySource.MinShortCodeLength and <= HatcherySource.MaxShortCodeLength
        && code.All(c => c is >= 'A' and <= 'Z');
}
