using Abp.Domain.Repositories;
using Abp.Domain.Services;
using Abp.Domain.Uow;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Compliance;

/// <summary>A compliance record listed on a printout (DEC-215).</summary>
public class PrintedDocumentDto
{
    public string Name { get; set; }
    public string Number { get; set; }
    public DateOnly? ExpiryDate { get; set; }
}

/// <summary>What the dispatch receipt and the trace sheet print from the farm's compliance records (DEC-215).</summary>
public class PrintedDocumentsResult
{
    /// <summary>The current record of the type marked as the farm's BFAR registration, or null.</summary>
    public string RegistrationNo { get; set; }

    /// <summary>Current records of the types marked "Show on printouts", in the Document types order.</summary>
    public List<PrintedDocumentDto> Others { get; set; } = new();
}

/// <summary>
/// Finds the records a printout shows by the document type's role, never by its name, so renaming a type keeps it on the
/// printouts (DEC-215). Only current records count: not archived and not expired on the day. With several current records of
/// one type, the latest issued is used.
/// </summary>
public class PrintedDocuments : DomainService
{
    private readonly IRepository<ComplianceDocument, Guid> _documents;

    public PrintedDocuments(IRepository<ComplianceDocument, Guid> documents)
    {
        _documents = documents;
    }

    [UnitOfWork]
    public virtual async Task<PrintedDocumentsResult> GetAsync(DateOnly today)
    {
        var docs = await _documents.GetAll().AsNoTracking().Include(d => d.Preset)
            .Where(d => !d.IsArchived && d.Preset != null && (d.Preset.IsFarmRegistration || (d.Preset.ShowOnPrintouts && d.Preset.IsActive)))
            .ToListAsync();
        var current = docs.Where(d => d.IsCurrent(today) && !string.IsNullOrWhiteSpace(d.DocumentNumber))
            .OrderByDescending(d => d.IssueDate).ThenByDescending(d => d.CreationTime).ToList();
        return new PrintedDocumentsResult
        {
            RegistrationNo = current.FirstOrDefault(d => d.Preset.IsFarmRegistration)?.DocumentNumber,
            Others = current.Where(d => !d.Preset.IsFarmRegistration)
                .GroupBy(d => d.PresetId).Select(g => g.First())
                .OrderBy(d => d.Preset.SortOrder).ThenBy(d => d.Preset.Name)
                .Select(d => new PrintedDocumentDto { Name = d.Preset.Name, Number = d.DocumentNumber, ExpiryDate = d.ExpiryDate })
                .ToList(),
        };
    }
}
