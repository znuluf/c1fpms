using Capstone.Domain;
using System;
using System.Linq;

namespace Capstone.Documents;

/// <summary>The kind of record a document is kept with; <see cref="StoredFile.OwnerId"/> is that record's id (DEC-162).</summary>
public enum DocumentOwnerType
{
    FryDelivery = 1,
    Hatchery = 2,

    /// <summary>A farm document record: a permit, license or certificate (the Documents page).</summary>
    Permit = 3,

    /// <summary>One hatchery certificate, e.g. a BFAR accreditation number (DEC-239): the certificate itself, as a photo or PDF.</summary>
    HatcheryCertificate = 4,

    /// <summary>A person's license or certificate (DEC-244): a photo or PDF of it.</summary>
    PersonCredential = 5,
}

/// <summary>What the paper is (DEC-162). Values never change meaning.</summary>
public enum DocumentKind
{
    /// <summary>Shrimp Fry Source Certificate (BFAR FAO 225-1).</summary>
    Sfsc = 1,
    BfarAccreditation = 2,
    /// <summary>Health or laboratory certificate (e.g. PCR test of the PL).</summary>
    HealthCertificate = 3,
    TransportPermit = 4,
    /// <summary>Invoice, delivery receipt or official receipt.</summary>
    InvoiceOrReceipt = 5,
    Other = 6,
    /// <summary>A copy of a farm permit or license (BFAR registration, ECC, business permit, water permit).</summary>
    PermitCopy = 7,
    /// <summary>A copy of a person's license, certificate or training certificate (DEC-244).</summary>
    CredentialCopy = 8,
}

/// <summary>
/// A photo or PDF kept with a hatchery, a fry delivery or a farm permit (DEC-162): the SFSC, accreditation, health certificate, permit,
/// invoice or any other paper. Stored in the database, so it is backed up with the farm's data and needs no file share on
/// the farm PC. Small: a phone photo or a scanned page.
/// </summary>
public class StoredFile : FarmEntity
{
    public const int MaxFileNameLength = 200;
    public const int MaxContentTypeLength = 100;
    public const int MaxTitleLength = 150;

    /// <summary>5 MB: a phone photo or a scanned page, with room to spare.</summary>
    public const int MaxBytes = 5 * 1024 * 1024;

    /// <summary>At most this many documents on one record.</summary>
    public const int MaxPerOwner = 20;

    public DocumentOwnerType OwnerType { get; set; }
    public Guid OwnerId { get; set; }
    public DocumentKind Kind { get; set; } = DocumentKind.Other;

    /// <summary>Optional words beside the kind, e.g. "PCR test, WSSV negative" or the certificate number.</summary>
    public string Title { get; set; }

    public string FileName { get; set; }
    public string ContentType { get; set; }
    public long SizeBytes { get; set; }
    public byte[] Content { get; set; }

    /// <summary>The file types accepted, told by the bytes each starts with, so a renamed file of another kind is refused.</summary>
    public static string DetectContentType(byte[] bytes)
    {
        bool StartsWith(params byte[] head) => bytes.Length >= head.Length && head.Select((b, i) => bytes[i] == b).All(x => x);
        if (StartsWith(0xFF, 0xD8, 0xFF)) return "image/jpeg";
        if (StartsWith(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) return "image/png";
        if (StartsWith(0x25, 0x50, 0x44, 0x46)) return "application/pdf";
        if (bytes.Length >= 12 && StartsWith(0x52, 0x49, 0x46, 0x46) && bytes[8] == 0x57 && bytes[9] == 0x45 && bytes[10] == 0x42 && bytes[11] == 0x50) return "image/webp";
        return null;
    }
}
