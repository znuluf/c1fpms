using Capstone.Domain;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Compliance;

public class DocumentPresetDto
{
    public Guid Id { get; set; }
    public Guid CategoryId { get; set; }

    [Required, StringLength(DocumentPreset.MaxNameLength)]
    public string Name { get; set; }

    [StringLength(DocumentPreset.MaxAgencyLength)]
    public string DefaultIssuingAgency { get; set; }

    public bool IsRequired { get; set; }
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; }

    /// <summary>Read only: the type holding the farm's BFAR registration (DEC-215).</summary>
    public bool IsFarmRegistration { get; set; }

    /// <summary>A current record of this type is listed on dispatch receipts and trace sheets (DEC-215).</summary>
    public bool ShowOnPrintouts { get; set; }
}

public class DocumentCategoryDto
{
    public Guid Id { get; set; }

    [Required, StringLength(DocumentCategory.MaxNameLength)]
    public string Name { get; set; }

    public bool RequiresExpiryDate { get; set; }
    public bool IsActive { get; set; } = true;
    public int DocumentCount { get; set; }
    public List<DocumentPresetDto> Presets { get; set; } = new();
}

public class ComplianceDocumentDto
{
    public Guid Id { get; set; }
    public Guid CategoryId { get; set; }
    public string CategoryName { get; set; }
    public Guid? PresetId { get; set; }
    public string Title { get; set; }
    public string DocumentNumber { get; set; }
    public string IssuingAgency { get; set; }
    public DateOnly? IssueDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }
    public bool IsPerpetual { get; set; }
    public int? DaysToExpiry { get; set; }
    public ExpiryStatus ExpiryStatus { get; set; }
    public string Notes { get; set; }
    public bool IsArchived { get; set; }
    public Guid? RenewedFromId { get; set; }
    public DateTime CreationTime { get; set; }
    public string RecordedBy { get; set; }
    public DateTime? LastModificationTime { get; set; }
    public string LastModifiedBy { get; set; }
}

/// <summary>One record with its renewal chain (DEC-239): the page for a farm document.</summary>
public class ComplianceDocumentDetailDto : ComplianceDocumentDto
{
    /// <summary>The record that renewed this one, when it was renewed.</summary>
    public Guid? RenewedById { get; set; }

    /// <summary>Every record in the renewal chain this one belongs to, this one included, newest first.</summary>
    public List<ComplianceDocumentDto> History { get; set; } = new();
}

public class GetDocumentsInput
{
    public Guid? CategoryId { get; set; }

    /// <summary>Optional expiry status filter (Active, Expiring soon, Expired, No expiry).</summary>
    public ExpiryStatus? Status { get; set; }

    public bool IncludeArchived { get; set; }

    /// <summary>Matches title, reference number or issuing agency.</summary>
    [StringLength(100)]
    public string Search { get; set; }
}

public class SaveDocumentInput
{
    /// <summary>Empty for a new record.</summary>
    public Guid Id { get; set; }

    public Guid CategoryId { get; set; }
    public Guid? PresetId { get; set; }

    /// <summary>Required when no preset is chosen; defaults to the preset name otherwise.</summary>
    [StringLength(ComplianceDocument.MaxTitleLength)]
    public string Title { get; set; }

    [Required, StringLength(ComplianceDocument.MaxNumberLength)]
    public string DocumentNumber { get; set; }

    [StringLength(ComplianceDocument.MaxAgencyLength)]
    public string IssuingAgency { get; set; }

    public DateOnly? IssueDate { get; set; }

    /// <summary>Perpetual / No expiry date. When false an expiry date is required.</summary>
    public bool IsPerpetual { get; set; }

    public DateOnly? ExpiryDate { get; set; }

    [StringLength(ComplianceDocument.MaxNotesLength)]
    public string Notes { get; set; }
}

public class RenewDocumentInput : SaveDocumentInput
{
    /// <summary>The record being renewed; it is archived when the renewal is saved.</summary>
    public Guid RenewedFromId { get; set; }
}

public class ArchiveDocumentInput
{
    public Guid Id { get; set; }
    public bool IsArchived { get; set; }
}

public class ComplianceStatusDto
{
    public List<RequiredPermitStatusDto> RequiredPermits { get; set; } = new();
    public List<string> MissingPermits { get; set; } = new();
    public int ActiveCount { get; set; }
    public int ExpiringSoonCount { get; set; }
    public int ExpiredCount { get; set; }
    public int NoExpiryCount { get; set; }
}

public class RequiredPermitStatusDto
{
    public Guid PresetId { get; set; }
    public string Name { get; set; }
    public string CategoryName { get; set; }
    public bool IsSatisfied { get; set; }
    public DateOnly? ValidUntil { get; set; }
}

/// <summary>
/// Compliance records, farm level (Ref 2.2, decision D-30). Records are tracked by reference number, category and
/// dates; there is no file storage and no approval step. Owner only.
/// </summary>
[AbpAuthorize(PermissionNames.Compliance)]
public class ComplianceAppService : CapstoneAppServiceBase
{
    private readonly IRepository<DocumentCategory, Guid> _categories;
    private readonly IRepository<DocumentPreset, Guid> _presets;
    private readonly IRepository<ComplianceDocument, Guid> _documents;
    private readonly ComplianceChecker _checker;

    public ComplianceAppService(IRepository<DocumentCategory, Guid> categories, IRepository<DocumentPreset, Guid> presets,
        IRepository<ComplianceDocument, Guid> documents, ComplianceChecker checker)
    {
        _categories = categories;
        _presets = presets;
        _documents = documents;
        _checker = checker;
    }

    // ------------------------------------------------------------------ configuration

    internal const string RegistrationKept = "This document type holds the farm's BFAR registration, which prints on dispatch receipts and trace sheets, so it cannot be removed. Rename it if the name is wrong.";

    public virtual async Task<List<DocumentCategoryDto>> GetCategories()
    {
        var counts = await _documents.GetAll().Where(d => !d.IsArchived).GroupBy(d => d.CategoryId)
            .Select(g => new { g.Key, Count = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.Count);
        var list = await _categories.GetAll().AsNoTracking().OrderBy(c => c.Name).ToListAsync();
        var presets = await _presets.GetAll().AsNoTracking().OrderBy(p => p.SortOrder).ThenBy(p => p.Name).ToListAsync();
        return list.Select(c => new DocumentCategoryDto
        {
            Id = c.Id, Name = c.Name, RequiresExpiryDate = c.RequiresExpiryDate, IsActive = c.IsActive,
            DocumentCount = counts.TryGetValue(c.Id, out var n) ? n : 0,
            Presets = presets.Where(p => p.CategoryId == c.Id).Select(p => new DocumentPresetDto
            {
                Id = p.Id, CategoryId = p.CategoryId, Name = p.Name, DefaultIssuingAgency = p.DefaultIssuingAgency,
                IsRequired = p.IsRequired, IsActive = p.IsActive, SortOrder = p.SortOrder,
                IsFarmRegistration = p.IsFarmRegistration, ShowOnPrintouts = p.ShowOnPrintouts,
            }).ToList(),
        }).ToList();
    }

    /// <summary>Adds or edits a category. Changes are audit-logged.</summary>
    public virtual async Task<DocumentCategoryDto> SaveCategory(DocumentCategoryDto input)
    {
        var name = NameText.Tidy(input.Name);
        var clash = await _categories.GetAll().Where(c => c.Name == name && c.Id != input.Id).Select(c => (bool?)c.IsActive).FirstOrDefaultAsync();
        if (clash.HasValue)
        {
            throw new UserFriendlyException(NameText.Taken("The category", name, !clash.Value));
        }

        DocumentCategory category;
        if (input.Id == Guid.Empty)
        {
            category = new DocumentCategory();
            await _categories.InsertAsync(category);
        }
        else
        {
            category = await _categories.GetAsync(input.Id);
        }

        if (!input.IsActive && category.IsActive && await _presets.GetAll().AnyAsync(p => p.CategoryId == category.Id && p.IsFarmRegistration))
        {
            throw new UserFriendlyException(RegistrationKept);
        }

        category.Name = name;
        category.RequiresExpiryDate = input.RequiresExpiryDate;
        category.IsActive = input.IsActive;
        await CurrentUnitOfWork.SaveChangesAsync();
        input.Id = category.Id;
        return input;
    }

    /// <summary>Adds or edits a preset title inside a category.</summary>
    public virtual async Task<DocumentPresetDto> SavePreset(DocumentPresetDto input)
    {
        var name = NameText.Tidy(input.Name);
        _ = await _categories.FirstOrDefaultAsync(input.CategoryId) ?? throw new UserFriendlyException("Category not found.");
        var clash = await _presets.GetAll().Where(p => p.CategoryId == input.CategoryId && p.Name == name && p.Id != input.Id).Select(p => (bool?)p.IsActive).FirstOrDefaultAsync();
        if (clash.HasValue)
        {
            throw new UserFriendlyException(NameText.Taken("The preset", name, !clash.Value));
        }

        DocumentPreset preset;
        if (input.Id == Guid.Empty)
        {
            var max = await _presets.GetAll().Where(p => p.CategoryId == input.CategoryId).MaxAsync(p => (int?)p.SortOrder) ?? 0;
            preset = new DocumentPreset { CategoryId = input.CategoryId, SortOrder = max + 1 };
            await _presets.InsertAsync(preset);
        }
        else
        {
            preset = await _presets.GetAsync(input.Id);
            if (preset.CategoryId != input.CategoryId)
            {
                throw new UserFriendlyException("A preset cannot be moved to another category.");
            }
        }

        if (preset.IsFarmRegistration && !input.IsActive)
        {
            throw new UserFriendlyException(RegistrationKept);
        }

        preset.Name = name;
        // The registration always prints, so it has no "Show on printouts" choice (DEC-215).
        preset.ShowOnPrintouts = !preset.IsFarmRegistration && input.ShowOnPrintouts;
        input.ShowOnPrintouts = preset.ShowOnPrintouts;
        input.IsFarmRegistration = preset.IsFarmRegistration;
        preset.DefaultIssuingAgency = string.IsNullOrWhiteSpace(input.DefaultIssuingAgency) ? null : input.DefaultIssuingAgency.Trim();
        preset.IsRequired = input.IsRequired;
        preset.IsActive = input.IsActive;
        await CurrentUnitOfWork.SaveChangesAsync();
        input.Id = preset.Id;
        input.SortOrder = preset.SortOrder;
        return input;
    }

    // ------------------------------------------------------------------ records

    public virtual async Task<List<ComplianceDocumentDto>> GetDocuments(GetDocumentsInput input)
    {
        var settings = await Farm.GetSettingsAsync();
        var today = await Farm.GetTodayAsync();
        var search = input.Search?.Trim();
        var docs = await _documents.GetAll().AsNoTracking().Include(d => d.Category)
            .Where(d => input.IncludeArchived || !d.IsArchived)
            .Where(d => !input.CategoryId.HasValue || d.CategoryId == input.CategoryId)
            .Where(d => string.IsNullOrEmpty(search) || d.Title.Contains(search) || d.DocumentNumber.Contains(search) || (d.IssuingAgency != null && d.IssuingAgency.Contains(search)))
            .ToListAsync();

        var names = await GetUserNamesAsync(docs.SelectMany(d => new[] { d.CreatorUserId, d.LastModifierUserId }));
        return docs
            .Select(d => Map(d, today, settings.DocumentExpiryAlertDays, names))
            .Where(d => !input.Status.HasValue || d.ExpiryStatus == input.Status.Value)
            // Most urgent first: expired, expiring soon, active, then no expiry; archived last.
            .OrderBy(d => d.IsArchived)
            .ThenBy(d => d.ExpiryStatus switch { ExpiryStatus.Expired => 0, ExpiryStatus.ExpiringSoon => 1, ExpiryStatus.Active => 2, _ => 3 })
            .ThenBy(d => d.ExpiryDate)
            .ThenBy(d => d.CategoryName).ThenBy(d => d.Title)
            .ToList();
    }

    /// <summary>One record and its renewal chain (DEC-239), for the document's page.</summary>
    public virtual async Task<ComplianceDocumentDetailDto> GetDocument(Guid id)
    {
        var settings = await Farm.GetSettingsAsync();
        var today = await Farm.GetTodayAsync();
        var d = await _documents.GetAll().AsNoTracking().Include(x => x.Category).FirstOrDefaultAsync(x => x.Id == id)
                ?? throw new UserFriendlyException("Compliance record not found.");

        // The chain: back through RenewedFromId (older records), then forward through the record renewed from each one.
        IQueryable<ComplianceDocument> all = _documents.GetAll().AsNoTracking().Include(x => x.Category);
        var seen = new HashSet<Guid> { d.Id };
        var older = new List<ComplianceDocument>();
        for (var x = d; x.RenewedFromId.HasValue && seen.Count < 100;)
        {
            var from = x.RenewedFromId.Value;
            x = await all.FirstOrDefaultAsync(c => c.Id == from);
            if (x == null || !seen.Add(x.Id))
            {
                break;
            }

            older.Add(x);
        }

        var newer = new List<ComplianceDocument>();
        for (var x = d; seen.Count < 100;)
        {
            var id0 = x.Id;
            x = await all.Where(c => c.RenewedFromId == id0).OrderByDescending(c => c.CreationTime).FirstOrDefaultAsync();
            if (x == null || !seen.Add(x.Id))
            {
                break;
            }

            newer.Add(x);
        }

        var chain = newer.AsEnumerable().Reverse().Append(d).Concat(older).ToList(); // newest first
        var names = await GetUserNamesAsync(chain.SelectMany(c => new[] { c.CreatorUserId, c.LastModifierUserId }));
        var dto = new ComplianceDocumentDetailDto();
        Fill(dto, d, today, settings.DocumentExpiryAlertDays, names);
        dto.RenewedById = newer.FirstOrDefault()?.Id;
        dto.History = chain.Select(c => Map(c, today, settings.DocumentExpiryAlertDays, names)).ToList();
        return dto;
    }

    public virtual async Task<Guid> CreateDocument(SaveDocumentInput input)
    {
        var d = new ComplianceDocument();
        await ApplyAsync(d, input, exceptId: null);
        return await _documents.InsertAndGetIdAsync(d);
    }

    public virtual async Task UpdateDocument(SaveDocumentInput input)
    {
        var d = await _documents.FirstOrDefaultAsync(input.Id) ?? throw new UserFriendlyException("Compliance record not found.");
        if (d.IsArchived)
        {
            throw new UserFriendlyException("Restore the record before editing it.");
        }

        await ApplyAsync(d, input, exceptId: d.Id);
    }

    /// <summary>
    /// Records a renewed permit: archives the earlier record and creates a new one linked to it, so the earlier record no
    /// longer raises expiry reminders. A renewal is the same document with a new validity period, so it keeps the earlier
    /// record's category, document type, title and issuing agency, and always has an expiry date; only the number, dates
    /// and notes come from the input (DEC-240). A different document is added with CreateDocument; a mistake on the
    /// record is fixed with UpdateDocument.
    /// </summary>
    public virtual async Task<Guid> RenewDocument(RenewDocumentInput input)
    {
        var old = await _documents.FirstOrDefaultAsync(input.RenewedFromId) ?? throw new UserFriendlyException("Compliance record not found.");
        if (old.IsArchived)
        {
            throw new UserFriendlyException("This record is archived; it may already have been renewed.");
        }

        input.CategoryId = old.CategoryId;
        input.PresetId = old.PresetId;
        input.Title = old.Title;
        input.IssuingAgency = old.IssuingAgency;
        input.IsPerpetual = false;

        // Validate everything before changing anything. The earlier record is excluded from the duplicate check so a
        // renewal may keep the same reference number. Starting from the earlier record's category and type lets a permit
        // whose type was removed later still be renewed, as it can still be edited.
        var renewed = new ComplianceDocument { RenewedFromId = old.Id, CategoryId = old.CategoryId, PresetId = old.PresetId };
        await ApplyAsync(renewed, input, exceptId: old.Id);

        old.IsArchived = true;
        await CurrentUnitOfWork.SaveChangesAsync(); // archive first so the unique index allows a reused number
        return await _documents.InsertAndGetIdAsync(renewed);
    }

    public virtual async Task SetArchived(ArchiveDocumentInput input)
    {
        var d = await _documents.GetAsync(input.Id);
        if (d.IsArchived == input.IsArchived)
        {
            return;
        }

        if (!input.IsArchived)
        {
            await EnsureUniqueNumberAsync(d.CategoryId, d.DocumentNumber, d.Id);
        }

        d.IsArchived = input.IsArchived;
    }

    public virtual async Task<ComplianceStatusDto> GetStatus()
    {
        var settings = await Farm.GetSettingsAsync();
        var today = await Farm.GetTodayAsync();
        var required = await _presets.GetAll().AsNoTracking().Include(p => p.Category)
            .Where(p => p.IsActive && p.IsRequired && p.Category.IsActive)
            .OrderBy(p => p.Category.Name).ThenBy(p => p.SortOrder).ToListAsync();
        var docs = await _documents.GetAll().AsNoTracking().Where(d => !d.IsArchived).ToListAsync();

        var result = new ComplianceStatusDto();
        foreach (var p in required)
        {
            var current = docs.Where(d => d.PresetId == p.Id && d.IsCurrent(today)).ToList();
            result.RequiredPermits.Add(new RequiredPermitStatusDto
            {
                PresetId = p.Id,
                Name = p.Name,
                CategoryName = p.Category.Name,
                IsSatisfied = current.Count > 0,
                ValidUntil = current.Count == 0 || current.Any(d => !d.ExpiryDate.HasValue) ? null : current.Max(d => d.ExpiryDate),
            });
        }

        result.MissingPermits = await _checker.GetMissingRequiredPermitsAsync(today);
        foreach (var d in docs)
        {
            switch (d.GetExpiryStatus(today, settings.DocumentExpiryAlertDays))
            {
                case ExpiryStatus.Active: result.ActiveCount++; break;
                case ExpiryStatus.ExpiringSoon: result.ExpiringSoonCount++; break;
                case ExpiryStatus.Expired: result.ExpiredCount++; break;
                default: result.NoExpiryCount++; break;
            }
        }

        return result;
    }

    // ------------------------------------------------------------------ rules

    /// <summary>Validates the input against decision D-30 and copies it onto the record.</summary>
    private async Task ApplyAsync(ComplianceDocument d, SaveDocumentInput input, Guid? exceptId)
    {
        var category = await _categories.FirstOrDefaultAsync(input.CategoryId) ?? throw new UserFriendlyException("Choose a category.");
        if (!category.IsActive && d.CategoryId != category.Id)
        {
            throw new UserFriendlyException($"The category '{category.Name}' was removed. Choose another category, or restore it under Farm › Settings › Document types.");
        }

        DocumentPreset preset = null;
        if (input.PresetId.HasValue)
        {
            preset = await _presets.FirstOrDefaultAsync(input.PresetId.Value);
            if (preset == null || preset.CategoryId != category.Id)
            {
                throw new UserFriendlyException("The document title does not belong to the chosen category.");
            }

            if (!preset.IsActive && d.PresetId != preset.Id)
            {
                throw new UserFriendlyException($"The document type '{preset.Name}' was removed. Choose another, or restore it under Farm › Settings › Document types.");
            }
        }

        var title = string.IsNullOrWhiteSpace(input.Title) ? preset?.Name : input.Title.Trim();
        if (string.IsNullOrWhiteSpace(title))
        {
            throw new UserFriendlyException("Enter a document title or choose a preset.");
        }

        var number = input.DocumentNumber?.Trim();
        if (string.IsNullOrWhiteSpace(number))
        {
            throw new UserFriendlyException("The document / reference number is required.");
        }

        var today = await Farm.GetTodayAsync();
        if (input.IssueDate.HasValue && input.IssueDate.Value > today)
        {
            throw new UserFriendlyException("The issue date cannot be in the future.");
        }

        DateOnly? expiry;
        if (input.IsPerpetual)
        {
            if (category.RequiresExpiryDate)
            {
                throw new UserFriendlyException($"Records in '{category.Name}' must have an expiry date; they cannot be perpetual.");
            }

            expiry = null;
        }
        else
        {
            expiry = input.ExpiryDate ?? throw new UserFriendlyException("Enter an expiry date, or tick Perpetual / No expiry date.");
            if (input.IssueDate.HasValue && expiry.Value < input.IssueDate.Value)
            {
                throw new UserFriendlyException("The expiry date cannot be before the issue date.");
            }
        }

        await EnsureUniqueNumberAsync(category.Id, number, exceptId);

        d.CategoryId = category.Id;
        d.PresetId = preset?.Id;
        d.Title = title;
        d.DocumentNumber = number;
        d.IssuingAgency = string.IsNullOrWhiteSpace(input.IssuingAgency) ? null : input.IssuingAgency.Trim();
        d.IssueDate = input.IssueDate;
        d.ExpiryDate = expiry;
        d.Notes = string.IsNullOrWhiteSpace(input.Notes) ? null : input.Notes.Trim();
    }

    /// <summary>One current (non-archived) record per reference number within a category; the database comparison ignores case.</summary>
    private async Task EnsureUniqueNumberAsync(Guid categoryId, string number, Guid? exceptId)
    {
        if (await _documents.GetAll().AnyAsync(x => x.CategoryId == categoryId && !x.IsArchived && x.DocumentNumber == number && x.Id != exceptId))
        {
            throw new UserFriendlyException($"Reference number '{number}' is already recorded in this category. Edit or renew that record instead.");
        }
    }

    internal static ComplianceDocumentDto Map(ComplianceDocument d, DateOnly today, int alertDays, Dictionary<long, string> names) =>
        Fill(new ComplianceDocumentDto(), d, today, alertDays, names);

    private static T Fill<T>(T dto, ComplianceDocument d, DateOnly today, int alertDays, Dictionary<long, string> names) where T : ComplianceDocumentDto
    {
        dto.Id = d.Id;
        dto.CategoryId = d.CategoryId;
        dto.CategoryName = d.Category?.Name;
        dto.PresetId = d.PresetId;
        dto.Title = d.Title;
        dto.DocumentNumber = d.DocumentNumber;
        dto.IssuingAgency = d.IssuingAgency;
        dto.IssueDate = d.IssueDate;
        dto.ExpiryDate = d.ExpiryDate;
        dto.IsPerpetual = d.IsPerpetual;
        dto.DaysToExpiry = d.ExpiryDate.HasValue ? d.ExpiryDate.Value.DayNumber - today.DayNumber : null;
        dto.ExpiryStatus = d.GetExpiryStatus(today, alertDays);
        dto.Notes = d.Notes;
        dto.IsArchived = d.IsArchived;
        dto.RenewedFromId = d.RenewedFromId;
        dto.CreationTime = d.CreationTime;
        dto.RecordedBy = NameOf(names, d.CreatorUserId);
        dto.LastModificationTime = d.LastModificationTime;
        dto.LastModifiedBy = NameOf(names, d.LastModifierUserId);
        return dto;
    }
}
