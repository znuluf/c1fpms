using Capstone.Domain;
using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Production;
using Capstone.Validation;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Resources;

public class HatcheryDto
{
    public Guid Id { get; set; }

    [Required, StringLength(HatcherySource.MaxNameLength)]
    public string Name { get; set; }

    /// <summary>2–6 capital letters, unique per farm; used in cycle codes. Required.</summary>
    [Required, StringLength(HatcherySource.MaxShortCodeLength)]
    public string ShortCode { get; set; }

    [Required, StringLength(HatcherySource.MaxAddressLength)]
    public string Address { get; set; }

    [StringLength(HatcherySource.MaxShortLength)]
    public string ContactPerson { get; set; }

    [Required, StringLength(50), Capstone.Validation.PhilippinePhone]
    public string Phone { get; set; }

    /// <summary>Optional e-mail of the hatchery's office (DEC-239).</summary>
    [OptionalEmailAddress, StringLength(HatcherySource.MaxEmailLength)]
    public string Email { get; set; }

    /// <summary>
    /// The current BFAR accreditation number (DEC-161). On a new hatchery, or one with no accreditation history yet, a number
    /// given here becomes the first row of the history; after that, renewals are added with AddCertificate.
    /// </summary>
    [StringLength(HatcherySource.MaxShortLength)]
    public string BfarAccreditationNo { get; set; }

    /// <summary>When the current accreditation expires, as on BFAR's list (DEC-161).</summary>
    public DateOnly? AccreditationExpiry { get; set; }

    /// <summary>Read only: worked out from the accreditation history when there is one.</summary>
    public AccreditationStatus AccreditationStatus { get; set; } = AccreditationStatus.Unknown;

    /// <summary>Read only: the current accreditation has expired as of the farm's today.</summary>
    public bool IsAccreditationExpired { get; set; }

    /// <summary>Read only: the hatchery has an accreditation history, so its number changes only by a renewal.</summary>
    public bool HasAccreditationHistory { get; set; }

    public int CycleCount { get; set; }
}

public class HatcheryDetailDto : HatcheryDto
{
    public List<HatcheryCertificateDto> Certificates { get; set; } = new();
}

public class HatcheryCertificateDto
{
    public Guid Id { get; set; }
    public Guid HatcheryId { get; set; }
    public CertificateType CertificateType { get; set; } = CertificateType.Health;

    [Required, StringLength(HatcheryCertificate.MaxNumberLength)]
    public string CertificateNo { get; set; }

    /// <summary>When it was issued, as printed on it (DEC-239). Optional.</summary>
    public DateOnly? IssueDate { get; set; }

    public DateOnly? ExpiryDate { get; set; }

    [StringLength(HatcheryCertificate.MaxNotesLength)]
    public string Notes { get; set; }

    /// <summary>Read only.</summary>
    public bool IsExpired { get; set; }

    /// <summary>Read only: this is the hatchery's current certificate of its type (health, or BFAR accreditation).</summary>
    public bool IsCurrent { get; set; }

    /// <summary>Read only.</summary>
    public string RecordedBy { get; set; }

    /// <summary>Read only.</summary>
    public DateTime CreationTime { get; set; }

    /// <summary>Read only.</summary>
    public DateTime? LastModificationTime { get; set; }

    /// <summary>Read only.</summary>
    public string LastModifiedBy { get; set; }
}

/// <summary>A pond stocked under an accreditation (the batch names it, AC-08).</summary>
public class AccreditationStockingDto
{
    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public Guid PondId { get; set; }
    public string PondCode { get; set; }
    public Guid CycleId { get; set; }
    public string CycleCode { get; set; }
    public DateOnly? StockingDate { get; set; }
    public long? PlCountStocked { get; set; }
}

/// <summary>One certificate's page (DEC-239): the certificate, its hatchery, the history of its type, and what used it.</summary>
public class HatcheryCertificatePageDto
{
    public HatcheryCertificateDto Certificate { get; set; }
    public Guid HatcheryId { get; set; }
    public string HatcheryName { get; set; }
    public string HatcheryShortCode { get; set; }

    /// <summary>The hatchery's certificates of the same type, this one included, newest first.</summary>
    public List<HatcheryCertificateDto> History { get; set; } = new();

    /// <summary>Ponds stocked under this accreditation, newest first.</summary>
    public List<AccreditationStockingDto> Stockings { get; set; } = new();
}

/// <summary>Hatchery Source Management (Ref 3.1), with certificate history. Owners manage; Technicians read.</summary>
[AbpAuthorize(PermissionNames.Hatcheries)]
public class HatcheryAppService : CapstoneAppServiceBase
{
    private readonly IRepository<HatcherySource, Guid> _hatcheries;
    private readonly IRepository<HatcheryCertificate, Guid> _certificates;
    private readonly IRepository<ProductionCycle, Guid> _cycles;
    private readonly IRepository<PondBatch, Guid> _batches;

    public HatcheryAppService(IRepository<HatcherySource, Guid> hatcheries, IRepository<HatcheryCertificate, Guid> certificates, IRepository<ProductionCycle, Guid> cycles,
        IRepository<PondBatch, Guid> batches)
    {
        _hatcheries = hatcheries;
        _certificates = certificates;
        _cycles = cycles;
        _batches = batches;
    }

    public virtual async Task<List<HatcheryDto>> GetAll()
    {
        var today = await Farm.GetTodayAsync();
        var counts = await _cycles.GetAll().GroupBy(c => c.FryDelivery.HatcheryId).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N);
        var list = await _hatcheries.GetAll().AsNoTracking().OrderBy(h => h.Name).ToListAsync();
        var certificates = (await _certificates.GetAll().AsNoTracking().ToListAsync()).ToLookup(c => c.HatcheryId);
        return list.Select(h => Map(new HatcheryDto(), h, certificates[h.Id], today, counts.TryGetValue(h.Id, out var n) ? n : 0)).ToList();
    }

    public virtual async Task<HatcheryDetailDto> Get(Guid id)
    {
        var h = await _hatcheries.GetAsync(id);
        var today = await Farm.GetTodayAsync();
        var certificates = await _certificates.GetAll().AsNoTracking().Where(c => c.HatcheryId == id)
            .OrderByDescending(c => c.ExpiryDate).ThenByDescending(c => c.CreationTime).ToListAsync();
        var dto = Map(new HatcheryDetailDto(), h, certificates, today, await _cycles.CountAsync(c => c.FryDelivery.HatcheryId == id));
        var current = HatcheryCertificate.CurrentHealthCertificate(certificates, today);
        var accreditation = HatcheryCertificate.CurrentAccreditation(certificates, today);
        var names = await GetUserNamesAsync(certificates.SelectMany(c => new[] { c.CreatorUserId, c.LastModifierUserId }));
        dto.Certificates = certificates.Select(c => MapCertificate(c, today, names,
            (current != null && c.Id == current.Id) || (accreditation != null && c.Id == accreditation.Id))).ToList();
        return dto;
    }

    /// <summary>One certificate's page (DEC-239): the certificate, the history of its type, and the ponds stocked under it.</summary>
    public virtual async Task<HatcheryCertificatePageDto> GetCertificate(Guid id)
    {
        var c = await _certificates.GetAll().AsNoTracking().FirstOrDefaultAsync(x => x.Id == id)
                ?? throw new UserFriendlyException("This certificate was not found. Open the hatchery to see its certificates.");
        var h = await _hatcheries.GetAsync(c.HatcheryId);
        var today = await Farm.GetTodayAsync();
        var history = await _certificates.GetAll().AsNoTracking().Where(x => x.HatcheryId == c.HatcheryId && x.CertificateType == c.CertificateType)
            .OrderByDescending(x => x.ExpiryDate).ThenByDescending(x => x.CreationTime).ToListAsync();
        var current = HatcheryCertificate.Current(history, c.CertificateType, today);
        var names = await GetUserNamesAsync(history.SelectMany(x => new[] { x.CreatorUserId, x.LastModifierUserId }));
        var stockings = await _batches.GetAll().AsNoTracking().Where(b => b.HatcheryAccreditationId == id)
            .OrderByDescending(b => b.StockingDate)
            .Select(b => new AccreditationStockingDto
            {
                BatchId = b.Id, BatchCode = b.BatchCode, PondId = b.PondId, PondCode = b.Pond.PondCode, CycleId = b.CycleId, CycleCode = b.Cycle.CycleCode,
                StockingDate = b.StockingDate, PlCountStocked = b.PlCountStocked,
            }).ToListAsync();
        return new HatcheryCertificatePageDto
        {
            Certificate = MapCertificate(c, today, names, current != null && current.Id == c.Id),
            HatcheryId = h.Id, HatcheryName = h.Name, HatcheryShortCode = h.ShortCode,
            History = history.Select(x => MapCertificate(x, today, names, current != null && current.Id == x.Id)).ToList(),
            Stockings = stockings,
        };
    }

    private static HatcheryCertificateDto MapCertificate(HatcheryCertificate c, DateOnly today, Dictionary<long, string> names, bool isCurrent) => new()
    {
        Id = c.Id, HatcheryId = c.HatcheryId, CertificateType = c.CertificateType, CertificateNo = c.CertificateNo,
        IssueDate = c.IssueDate, ExpiryDate = c.ExpiryDate, Notes = c.Notes, IsExpired = c.IsExpiredOn(today), IsCurrent = isCurrent,
        RecordedBy = NameOf(names, c.CreatorUserId), CreationTime = c.CreationTime,
        LastModificationTime = c.LastModificationTime, LastModifiedBy = NameOf(names, c.LastModifierUserId),
    };

    /// <summary>The dates on a certificate must make sense: not issued in the future, and not expiring before it was issued.</summary>
    private async Task CheckCertificateDatesAsync(DateOnly? issueDate, DateOnly? expiryDate)
    {
        if (issueDate.HasValue && issueDate.Value > await Farm.GetTodayAsync())
        {
            throw new UserFriendlyException("The issue date cannot be in the future.");
        }

        if (issueDate.HasValue && expiryDate.HasValue && expiryDate.Value < issueDate.Value)
        {
            throw new UserFriendlyException("The expiry date cannot be before the issue date.");
        }
    }

    private static string Tidy(string text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();

    public virtual async Task<List<LookupDto>> GetLookup()
    {
        return await _hatcheries.GetAll().AsNoTracking().OrderBy(h => h.Name)
            .Select(h => new LookupDto { Id = h.Id, Name = h.Name + " (" + h.ShortCode + ")" }).ToListAsync();
    }

    [AbpAuthorize(PermissionNames.Hatcheries_Manage)]
    public virtual async Task<Guid> Save(HatcheryDto input)
    {
        var name = NameText.Tidy(input.Name);
        if (await _hatcheries.GetAll().AnyAsync(h => h.Name == name && h.Id != input.Id))
        {
            throw new UserFriendlyException($"A hatchery named '{name}' already exists.");
        }

        var isNew = input.Id == Guid.Empty;
        var h = isNew ? new HatcherySource() : await _hatcheries.GetAsync(input.Id);
        if (string.IsNullOrWhiteSpace(input.ShortCode))
        {
            throw new UserFriendlyException("The short code is required: 2 to 6 letters, used in cycle codes.");
        }

        if (string.IsNullOrWhiteSpace(input.Address) || string.IsNullOrWhiteSpace(input.Phone))
        {
            throw new UserFriendlyException("The address and phone number are required, so the hatchery can be reached about a delivery.");
        }

        var shortCode = input.ShortCode.Trim().ToUpperInvariant();
        if (!HatcheryNaming.IsValidShortCode(shortCode))
        {
            throw new UserFriendlyException($"The short code must be {HatcherySource.MinShortCodeLength} to {HatcherySource.MaxShortCodeLength} letters A–Z, for example SHI.");
        }

        if (shortCode != h.ShortCode)
        {
            if (!isNew && await _cycles.GetAll().AnyAsync(c => c.FryDelivery.HatcheryId == h.Id))
            {
                throw new UserFriendlyException("The short code cannot change once a production cycle uses this hatchery, because cycle codes include it.");
            }

            if (await _hatcheries.GetAll().AnyAsync(x => x.ShortCode == shortCode && x.Id != input.Id))
            {
                throw new UserFriendlyException($"The short code '{shortCode}' is already used by another hatchery. Enter a different short code.");
            }
        }

        h.Name = name;
        h.ShortCode = shortCode;
        h.Address = input.Address.Trim();
        h.ContactPerson = input.ContactPerson;
        h.Phone = input.Phone.Trim();
        h.Email = Tidy(input.Email);
        var id = isNew ? await _hatcheries.InsertAndGetIdAsync(h) : h.Id;

        // DEC-161: the accreditation number lives in its history. A number typed here starts the history when there is none
        // yet; afterwards the form shows it read-only and a renewal adds the next number.
        var number = input.BfarAccreditationNo?.Trim();
        var hasHistory = !isNew && await _certificates.GetAll().AnyAsync(c => c.HatcheryId == id && c.CertificateType == CertificateType.BfarAccreditation);
        if (!hasHistory && !string.IsNullOrEmpty(number))
        {
            await _certificates.InsertAsync(new HatcheryCertificate
            {
                HatcheryId = id, CertificateType = CertificateType.BfarAccreditation, CertificateNo = number, ExpiryDate = input.AccreditationExpiry,
            });
            await CurrentUnitOfWork.SaveChangesAsync();
            await SyncAccreditationAsync(h, id);
        }
        else if (!hasHistory)
        {
            h.BfarAccreditationNo = null;
            h.AccreditationStatus = AccreditationStatus.Unknown;
        }

        return id;
    }

    /// <summary>Adds a certificate (a renewal adds a new one; earlier ones stay in the history).</summary>
    [AbpAuthorize(PermissionNames.Hatcheries_Manage)]
    public virtual async Task<Guid> AddCertificate(HatcheryCertificateDto input)
    {
        await _hatcheries.GetAsync(input.HatcheryId);
        if (!Enum.IsDefined(input.CertificateType))
        {
            throw new UserFriendlyException("Choose the certificate type.");
        }

        var number = input.CertificateNo.Trim();
        await CheckCertificateDatesAsync(input.IssueDate, input.ExpiryDate);
        if (input.CertificateType == CertificateType.BfarAccreditation)
        {
            var history = await _certificates.GetAll().Where(c => c.HatcheryId == input.HatcheryId && c.CertificateType == CertificateType.BfarAccreditation).ToListAsync();
            if (history.Any(c => c.CertificateNo == number))
            {
                throw new UserFriendlyException($"Accreditation no. {number} is already in this hatchery's history.");
            }

            // A hatchery whose number was typed before the history existed keeps that number as the first row (DEC-161).
            var hatchery = await _hatcheries.GetAsync(input.HatcheryId);
            if (history.Count == 0 && !string.IsNullOrWhiteSpace(hatchery.BfarAccreditationNo) && hatchery.BfarAccreditationNo.Trim() != number)
            {
                await _certificates.InsertAsync(new HatcheryCertificate
                {
                    HatcheryId = input.HatcheryId, CertificateType = CertificateType.BfarAccreditation, CertificateNo = hatchery.BfarAccreditationNo.Trim(),
                });
            }
        }

        var id = await _certificates.InsertAndGetIdAsync(new HatcheryCertificate
        {
            HatcheryId = input.HatcheryId, CertificateType = input.CertificateType, CertificateNo = number,
            IssueDate = input.IssueDate, ExpiryDate = input.ExpiryDate, Notes = Tidy(input.Notes),
        });
        if (input.CertificateType == CertificateType.BfarAccreditation)
        {
            await SyncAccreditationAsync(await _hatcheries.GetAsync(input.HatcheryId), input.HatcheryId);
        }

        return id;
    }

    /// <summary>
    /// Copies the current accreditation onto the hatchery (DEC-161), so the hatchery list, fry deliveries, reports and trace
    /// records name it: its number, and Accredited or, once it has expired, Not accredited. No history: unknown.
    /// </summary>
    private async Task SyncAccreditationAsync(HatcherySource h, Guid hatcheryId)
    {
        var today = await Farm.GetTodayAsync();
        var history = await _certificates.GetAll().Where(c => c.HatcheryId == hatcheryId && c.CertificateType == CertificateType.BfarAccreditation).ToListAsync();
        var current = HatcheryCertificate.CurrentAccreditation(history, today);
        h.BfarAccreditationNo = current?.CertificateNo;
        h.AccreditationStatus = current == null ? AccreditationStatus.Unknown : current.IsExpiredOn(today) ? AccreditationStatus.NotAccredited : AccreditationStatus.Accredited;
    }

    /// <summary>
    /// Corrects a certificate's number, dates or note, for a typing mistake (DEC-238, DEC-239). A certificate is never removed: stockings
    /// name the accreditation they were made under, and a renewal is added as a new number with AddCertificate.
    /// </summary>
    [AbpAuthorize(PermissionNames.Hatcheries_Manage)]
    public virtual async Task UpdateCertificate(HatcheryCertificateDto input)
    {
        var certificate = await _certificates.GetAsync(input.Id);
        var number = input.CertificateNo?.Trim();
        if (string.IsNullOrEmpty(number))
        {
            throw new UserFriendlyException("Enter the accreditation number as it appears on BFAR's list.");
        }

        if (await _certificates.GetAll().AnyAsync(c => c.HatcheryId == certificate.HatcheryId && c.CertificateType == certificate.CertificateType
            && c.Id != certificate.Id && c.CertificateNo == number))
        {
            throw new UserFriendlyException($"{number} is already in this hatchery's history. Enter a different number.");
        }

        await CheckCertificateDatesAsync(input.IssueDate, input.ExpiryDate);
        certificate.CertificateNo = number;
        certificate.IssueDate = input.IssueDate;
        certificate.ExpiryDate = input.ExpiryDate;
        certificate.Notes = Tidy(input.Notes);
        if (certificate.CertificateType == CertificateType.BfarAccreditation)
        {
            await CurrentUnitOfWork.SaveChangesAsync();
            await SyncAccreditationAsync(await _hatcheries.GetAsync(certificate.HatcheryId), certificate.HatcheryId);
        }
    }

    private static T Map<T>(T dto, HatcherySource h, IEnumerable<HatcheryCertificate> certificates, DateOnly today, int cycles) where T : HatcheryDto
    {
        dto.Id = h.Id;
        dto.Name = h.Name;
        dto.ShortCode = h.ShortCode;
        dto.Address = h.Address;
        dto.ContactPerson = h.ContactPerson;
        dto.Phone = h.Phone;
        dto.Email = h.Email;
        // DEC-161: with an accreditation history, the number and status come from it as of today, so an expiry shows at once.
        var accreditation = HatcheryCertificate.CurrentAccreditation(certificates, today);
        dto.HasAccreditationHistory = certificates.Any(c => c.CertificateType == CertificateType.BfarAccreditation);
        dto.BfarAccreditationNo = accreditation?.CertificateNo ?? h.BfarAccreditationNo;
        dto.AccreditationExpiry = accreditation?.ExpiryDate;
        dto.IsAccreditationExpired = accreditation != null && accreditation.IsExpiredOn(today);
        dto.AccreditationStatus = accreditation == null ? h.AccreditationStatus
            : dto.IsAccreditationExpired ? AccreditationStatus.NotAccredited : AccreditationStatus.Accredited;
        dto.CycleCount = cycles;
        return dto;
    }
}
