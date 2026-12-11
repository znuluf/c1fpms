using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Compliance;
using Capstone.Personnel;
using Capstone.Resources;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Documents;

/// <summary>A document's details, for the list (DEC-162). No content: that comes with <see cref="DocumentAppService.Get"/>.</summary>
public class DocumentDto
{
    public Guid Id { get; set; }
    public DocumentOwnerType OwnerType { get; set; }
    public Guid OwnerId { get; set; }
    public DocumentKind Kind { get; set; }
    public string Title { get; set; }
    public string FileName { get; set; }
    public string ContentType { get; set; }
    public long SizeBytes { get; set; }
    public DateTime UploadedAtUtc { get; set; }
    public string UploadedBy { get; set; }
}

/// <summary>A document with its content, base64, to show or save in the browser.</summary>
public class DocumentFileDto : DocumentDto
{
    public string Base64 { get; set; }
}

public class GetDocumentsInput
{
    public DocumentOwnerType OwnerType { get; set; }
    public Guid OwnerId { get; set; }
}

/// <summary>A photo or PDF sent from the browser as base64 (DEC-162).</summary>
public class UploadDocumentInput
{
    public DocumentOwnerType OwnerType { get; set; }
    public Guid OwnerId { get; set; }
    public DocumentKind Kind { get; set; } = DocumentKind.Other;

    [StringLength(StoredFile.MaxTitleLength)]
    public string Title { get; set; }

    [Required, StringLength(StoredFile.MaxFileNameLength)]
    public string FileName { get; set; }

    /// <summary>Base64 of the file (a data: URL is accepted too); at most 5 MB once decoded.</summary>
    [Required]
    public string Base64 { get; set; }
}

/// <summary>
/// Papers kept with a hatchery, a fry delivery or a farm permit (DEC-162): the SFSC, BFAR accreditation, health or lab certificates,
/// permits, invoices and anything else, as photos or PDFs. Whoever may see the record sees its documents; adding and
/// removing follows who may change the record (for fry deliveries, also whoever receives fry, since papers come with them).
/// </summary>
[AbpAuthorize]
public class DocumentAppService : CapstoneAppServiceBase
{
    private readonly IRepository<StoredFile, Guid> _files;
    private readonly IRepository<FryDelivery, Guid> _deliveries;
    private readonly IRepository<HatcherySource, Guid> _hatcheries;
    private readonly IRepository<ComplianceDocument, Guid> _permits;
    private readonly IRepository<HatcheryCertificate, Guid> _certificates;
    private readonly IRepository<PersonCredential, Guid> _credentials;
    private readonly IRepository<Person, Guid> _people;

    public DocumentAppService(IRepository<StoredFile, Guid> files, IRepository<FryDelivery, Guid> deliveries, IRepository<HatcherySource, Guid> hatcheries,
        IRepository<ComplianceDocument, Guid> permits, IRepository<HatcheryCertificate, Guid> certificates,
        IRepository<PersonCredential, Guid> credentials, IRepository<Person, Guid> people)
    {
        _credentials = credentials;
        _people = people;
        _permits = permits;
        _certificates = certificates;
        _files = files;
        _deliveries = deliveries;
        _hatcheries = hatcheries;
    }

    /// <summary>The record's documents, newest first.</summary>
    public virtual async Task<List<DocumentDto>> GetAll(GetDocumentsInput input)
    {
        await RequireAsync(input.OwnerType, change: false, input.OwnerId);
        var rows = await _files.GetAll().AsNoTracking()
            .Where(f => f.OwnerType == input.OwnerType && f.OwnerId == input.OwnerId)
            .OrderByDescending(f => f.CreationTime)
            .Select(f => new { f.Id, f.OwnerType, f.OwnerId, f.Kind, f.Title, f.FileName, f.ContentType, f.SizeBytes, f.CreationTime, f.CreatorUserId })
            .ToListAsync();
        var names = await GetUserNamesAsync(rows.Select(r => r.CreatorUserId));
        return rows.Select(f => new DocumentDto
        {
            Id = f.Id, OwnerType = f.OwnerType, OwnerId = f.OwnerId, Kind = f.Kind, Title = f.Title, FileName = f.FileName, ContentType = f.ContentType,
            SizeBytes = f.SizeBytes, UploadedAtUtc = f.CreationTime, UploadedBy = NameOf(names, f.CreatorUserId),
        }).ToList();
    }

    /// <summary>One document with its content, to open or save.</summary>
    public virtual async Task<DocumentFileDto> Get(EntityDto<Guid> input)
    {
        var f = await _files.FirstOrDefaultAsync(input.Id) ?? throw new UserFriendlyException("This document was removed.");
        await RequireAsync(f.OwnerType, change: false, f.OwnerId);
        var names = await GetUserNamesAsync(new[] { f.CreatorUserId });
        return new DocumentFileDto
        {
            Id = f.Id, OwnerType = f.OwnerType, OwnerId = f.OwnerId, Kind = f.Kind, Title = f.Title, FileName = f.FileName, ContentType = f.ContentType,
            SizeBytes = f.SizeBytes, UploadedAtUtc = f.CreationTime, UploadedBy = NameOf(names, f.CreatorUserId), Base64 = Convert.ToBase64String(f.Content),
        };
    }

    /// <summary>Keeps a photo (JPEG, PNG or WebP) or a PDF of at most 5 MB with the record.</summary>
    public virtual async Task<DocumentDto> Upload(UploadDocumentInput input)
    {
        await RequireAsync(input.OwnerType, change: true);
        if (!Enum.IsDefined(input.Kind))
        {
            throw new UserFriendlyException("Choose what the document is.");
        }

        var exists = input.OwnerType switch
        {
            DocumentOwnerType.FryDelivery => await _deliveries.GetAll().AnyAsync(d => d.Id == input.OwnerId),
            DocumentOwnerType.Hatchery => await _hatcheries.GetAll().AnyAsync(h => h.Id == input.OwnerId),
            DocumentOwnerType.Permit => await _permits.GetAll().AnyAsync(p => p.Id == input.OwnerId),
            DocumentOwnerType.HatcheryCertificate => await _certificates.GetAll().AnyAsync(c => c.Id == input.OwnerId),
            DocumentOwnerType.PersonCredential => await _credentials.GetAll().AnyAsync(c => c.Id == input.OwnerId),
            _ => false,
        };
        if (!exists)
        {
            throw new UserFriendlyException("The record this document belongs to was not found.");
        }

        if (await _files.CountAsync(f => f.OwnerType == input.OwnerType && f.OwnerId == input.OwnerId) >= StoredFile.MaxPerOwner)
        {
            throw new UserFriendlyException($"A record can keep at most {StoredFile.MaxPerOwner} documents. Remove one you no longer need first.");
        }

        byte[] bytes;
        try
        {
            var base64 = input.Base64.Trim();
            var comma = base64.IndexOf(',');
            bytes = Convert.FromBase64String(base64.StartsWith("data:", StringComparison.Ordinal) && comma > 0 ? base64[(comma + 1)..] : base64);
        }
        catch (FormatException)
        {
            throw new UserFriendlyException("The file could not be read. Choose it again.");
        }

        if (bytes.Length == 0)
        {
            throw new UserFriendlyException("The file is empty. Choose the photo or scan again.");
        }

        if (bytes.Length > StoredFile.MaxBytes)
        {
            throw new UserFriendlyException("The file is larger than 5 MB. Take the photo at a lower size, or scan it as a PDF.");
        }

        var contentType = StoredFile.DetectContentType(bytes)
                          ?? throw new UserFriendlyException("Only a photo (JPEG, PNG or WebP) or a PDF can be kept.");
        var fileName = System.IO.Path.GetFileName(input.FileName.Trim());
        var file = new StoredFile
        {
            OwnerType = input.OwnerType, OwnerId = input.OwnerId, Kind = input.Kind,
            Title = string.IsNullOrWhiteSpace(input.Title) ? null : input.Title.Trim(),
            FileName = string.IsNullOrWhiteSpace(fileName) ? "document" : fileName[..Math.Min(fileName.Length, StoredFile.MaxFileNameLength)],
            ContentType = contentType, SizeBytes = bytes.Length, Content = bytes,
        };
        await _files.InsertAsync(file);
        await CurrentUnitOfWork.SaveChangesAsync();
        var names = await GetUserNamesAsync(new[] { file.CreatorUserId });
        return new DocumentDto
        {
            Id = file.Id, OwnerType = file.OwnerType, OwnerId = file.OwnerId, Kind = file.Kind, Title = file.Title, FileName = file.FileName,
            ContentType = file.ContentType, SizeBytes = file.SizeBytes, UploadedAtUtc = file.CreationTime, UploadedBy = NameOf(names, file.CreatorUserId),
        };
    }

    /// <summary>Removes a document added by mistake (kept in the deleted records, like other farm data).</summary>
    public virtual async Task Delete(EntityDto<Guid> input)
    {
        var f = await _files.FirstOrDefaultAsync(input.Id);
        if (f == null)
        {
            return;
        }

        await RequireAsync(f.OwnerType, change: true);
        await _files.DeleteAsync(f);
    }

    /// <summary>Whether the signed-in person may add and remove documents on this kind of record.</summary>
    public virtual async Task<bool> GetCanChange(DocumentOwnerType ownerType)
    {
        try
        {
            await RequireAsync(ownerType, change: true);
            return true;
        }
        catch (AbpAuthorizationException)
        {
            return false;
        }
    }

    private async Task RequireAsync(DocumentOwnerType ownerType, bool change, Guid? ownerId = null)
    {
        // DEC-244: a person's credential scans are the Owner's; the person may open their own.
        if (ownerType == DocumentOwnerType.PersonCredential && !change && ownerId.HasValue && !await IsGrantedAsync(PermissionNames.Personnel))
        {
            var userId = AbpSession.UserId;
            var own = userId.HasValue && await (from c in _credentials.GetAll()
                                                join p in _people.GetAll() on c.PersonId equals p.Id
                                                where c.Id == ownerId.Value && p.UserId == userId
                                                select c.Id).AnyAsync();
            if (own)
            {
                return;
            }
        }

        var allowed = ownerType switch
        {
            DocumentOwnerType.FryDelivery => change
                ? await IsGrantedAsync(PermissionNames.FryDeliveries_UpdateStatus) || await IsGrantedAsync(PermissionNames.FryDeliveries_Manage)
                : await IsGrantedAsync(PermissionNames.FryDeliveries),
            DocumentOwnerType.Hatchery or DocumentOwnerType.HatcheryCertificate => await IsGrantedAsync(change ? PermissionNames.Hatcheries_Manage : PermissionNames.Hatcheries),
            // Permits are the Owner's (Farm.Compliance), for seeing and for changing.
            DocumentOwnerType.Permit => await IsGrantedAsync(PermissionNames.Compliance),
            DocumentOwnerType.PersonCredential => await IsGrantedAsync(PermissionNames.Personnel),
            _ => false,
        };
        if (!allowed)
        {
            throw new AbpAuthorizationException(change ? "You cannot add or remove documents here." : "You cannot see these documents.");
        }
    }
}
