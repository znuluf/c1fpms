using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Runtime.Session;
using Capstone.Authorization;
using Capstone.Compliance;
using Capstone.Personnel;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Alerts;

/// <summary>A staff license or certificate that has expired or expires soon (DEC-244).</summary>
public class CredentialAlertDto
{
    public Guid CredentialId { get; set; }
    public Guid PersonId { get; set; }
    public string PersonName { get; set; }
    public string Name { get; set; }
    public DateOnly ExpiryDate { get; set; }
    public bool IsExpired { get; set; }
}

public class NotificationDto
{
    public Guid Id { get; set; }
    public FarmNotificationType Type { get; set; }
    public string Message { get; set; }
    public string RelatedRecordType { get; set; }
    public Guid? RelatedRecordId { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public bool IsRead { get; set; }
}

public class GetNotificationsInput
{
    public bool UnreadOnly { get; set; }
    public int MaxResultCount { get; set; } = 50;
}

public class MarkReadInput
{
    public List<Guid> Ids { get; set; } = new();
}

/// <summary>In-app notifications (no email or SMS in Phase 1).</summary>
[AbpAuthorize(PermissionNames.Dashboard)]
public class NotificationAppService : CapstoneAppServiceBase
{
    private readonly IRepository<FarmNotification, Guid> _notifications;
    private readonly IRepository<FarmNotificationRead, Guid> _reads;
    private readonly IRepository<ComplianceDocument, Guid> _documents;
    private readonly FarmAlertPublisher _publisher;
    private readonly IRepository<PersonCredential, Guid> _credentials;
    private readonly IRepository<Person, Guid> _people;

    public NotificationAppService(IRepository<FarmNotification, Guid> notifications, IRepository<FarmNotificationRead, Guid> reads,
        IRepository<ComplianceDocument, Guid> documents, FarmAlertPublisher publisher,
        IRepository<PersonCredential, Guid> credentials, IRepository<Person, Guid> people)
    {
        _credentials = credentials;
        _people = people;
        _notifications = notifications;
        _reads = reads;
        _documents = documents;
        _publisher = publisher;
    }

    public virtual async Task<List<NotificationDto>> GetMine(GetNotificationsInput input)
    {
        var isOwner = await IsGrantedAsync(PermissionNames.Dashboard_Full);
        if (isOwner)
        {
            await RefreshDocumentAlertsAsync();
        }

        var userId = AbpSession.GetUserId();
        var readIds = _reads.GetAll().Where(r => r.UserId == userId).Select(r => r.NotificationId);
        var query = _notifications.GetAll().AsNoTracking().Where(n => isOwner || !n.OwnersOnly);
        if (input.UnreadOnly)
        {
            query = query.Where(n => !readIds.Contains(n.Id));
        }

        var list = await query.OrderByDescending(n => n.CreatedAtUtc).Take(Math.Clamp(input.MaxResultCount, 1, 200)).ToListAsync();
        var ids = list.Select(n => n.Id).ToList();
        var read = await _reads.GetAll().Where(r => r.UserId == userId && ids.Contains(r.NotificationId)).Select(r => r.NotificationId).ToListAsync();
        return list.Select(n => new NotificationDto
        {
            Id = n.Id, Type = n.Type, Message = n.Message, RelatedRecordType = n.RelatedRecordType, RelatedRecordId = n.RelatedRecordId,
            CreatedAtUtc = n.CreatedAtUtc, IsRead = read.Contains(n.Id),
        }).ToList();
    }

    public virtual async Task<int> GetUnreadCount()
    {
        var isOwner = await IsGrantedAsync(PermissionNames.Dashboard_Full);
        if (isOwner)
        {
            await RefreshDocumentAlertsAsync();
        }

        var userId = AbpSession.GetUserId();
        var readIds = _reads.GetAll().Where(r => r.UserId == userId).Select(r => r.NotificationId);
        return await _notifications.GetAll().Where(n => (isOwner || !n.OwnersOnly) && !readIds.Contains(n.Id)).CountAsync();
    }

    public virtual async Task MarkRead(MarkReadInput input)
    {
        var userId = AbpSession.GetUserId();
        var existing = await _reads.GetAll().Where(r => r.UserId == userId && input.Ids.Contains(r.NotificationId)).Select(r => r.NotificationId).ToListAsync();
        var valid = await _notifications.GetAll().Where(n => input.Ids.Contains(n.Id)).Select(n => n.Id).ToListAsync();
        foreach (var id in valid.Except(existing))
        {
            await _reads.InsertAsync(new FarmNotificationRead { Id = Guid.NewGuid(), NotificationId = id, UserId = userId, ReadAtUtc = DateTime.UtcNow });
        }
    }

    public virtual async Task MarkAllRead()
    {
        var isOwner = await IsGrantedAsync(PermissionNames.Dashboard_Full);
        var userId = AbpSession.GetUserId();
        var readIds = _reads.GetAll().Where(r => r.UserId == userId).Select(r => r.NotificationId);
        var ids = await _notifications.GetAll().Where(n => (isOwner || !n.OwnersOnly) && !readIds.Contains(n.Id)).Select(n => n.Id).ToListAsync();
        await MarkRead(new MarkReadInput { Ids = ids });
    }

    /// <summary>
    /// DEC-244: the licenses and certificates of people still working on the farm that have expired or expire within
    /// the farm's alert window, for Needs attention (the bell already lists them).
    /// </summary>
    internal async Task<List<CredentialAlertDto>> GetCredentialAlertsAsync(DateOnly today, DateOnly horizon)
    {
        var rows = await (from c in _credentials.GetAll().AsNoTracking()
                          join p in _people.GetAll().AsNoTracking() on c.PersonId equals p.Id
                          where p.Status == PersonStatus.Active && c.ExpiryDate != null && c.ExpiryDate <= horizon
                          orderby c.ExpiryDate
                          select new { CredentialId = c.Id, PersonId = p.Id, Name = c.CredentialType.Name, c.ExpiryDate, p.FirstName, p.LastName }).ToListAsync();
        return rows.Select(r => new CredentialAlertDto
        {
            CredentialId = r.CredentialId, PersonId = r.PersonId, PersonName = $"{r.FirstName} {r.LastName}", Name = r.Name, ExpiryDate = r.ExpiryDate!.Value,
            IsExpired = r.ExpiryDate < today,
        }).ToList();
    }

    /// <summary>Creates one reminder per document when it enters the alert window and one when it expires (AC-03).</summary>
    internal async Task RefreshDocumentAlertsAsync()
    {
        var settings = await Farm.GetSettingsAsync();
        var today = await Farm.GetTodayAsync();
        var horizon = today.AddDays(settings.DocumentExpiryAlertDays);
        var docs = await _documents.GetAll().AsNoTracking().Include(d => d.Category)
            .Where(d => !d.IsArchived && d.ExpiryDate != null && d.ExpiryDate <= horizon).ToListAsync();
        foreach (var d in docs)
        {
            var status = d.GetExpiryStatus(today, settings.DocumentExpiryAlertDays);
            if (status == ExpiryStatus.Expired)
            {
                await _publisher.PublishAsync(FarmNotificationType.DocumentExpired, "ComplianceDocument", d.Id,
                    $"Expired: {d.Category?.Name} \"{d.Title}\" expired on {d.ExpiryDate:MMM d, yyyy}.", ownersOnly: true, oncePerRecord: true);
            }
            else if (status == ExpiryStatus.ExpiringSoon)
            {
                await _publisher.PublishAsync(FarmNotificationType.DocumentExpiring, "ComplianceDocument", d.Id,
                    $"Expiring soon: {d.Category?.Name} \"{d.Title}\" expires on {d.ExpiryDate:MMM d, yyyy}.", ownersOnly: true, oncePerRecord: true);
            }
        }

        // DEC-244: the licenses and certificates of people still working on the farm, in the same window.
        var credentials = await (from c in _credentials.GetAll().AsNoTracking()
                                 join p in _people.GetAll().AsNoTracking() on c.PersonId equals p.Id
                                 where p.Status == PersonStatus.Active && c.ExpiryDate != null && c.ExpiryDate <= horizon
                                 select new { c.Id, Name = c.CredentialType.Name, c.ExpiryDate, p.FirstName, p.LastName }).ToListAsync();
        foreach (var c in credentials)
        {
            var who = $"{c.FirstName} {c.LastName}";
            if (c.ExpiryDate < today)
            {
                await _publisher.PublishAsync(FarmNotificationType.DocumentExpired, "PersonCredential", c.Id,
                    $"Expired: {who}'s {c.Name} expired on {c.ExpiryDate:MMM d, yyyy}.", ownersOnly: true, oncePerRecord: true);
            }
            else
            {
                await _publisher.PublishAsync(FarmNotificationType.DocumentExpiring, "PersonCredential", c.Id,
                    $"Expiring soon: {who}'s {c.Name} expires on {c.ExpiryDate:MMM d, yyyy}.", ownersOnly: true, oncePerRecord: true);
            }
        }

        await CurrentUnitOfWork.SaveChangesAsync();
    }
}
