using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Runtime.Session;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Authorization.Roles;
using Capstone.Common;
using Capstone.Domain;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Personnel;

public class GetPeopleInput
{
    /// <summary>Active (default), Left, or null for everyone.</summary>
    public PersonStatus? Status { get; set; } = PersonStatus.Active;
}

/// <summary>One row of the People list (DEC-244).</summary>
public class PersonListDto
{
    public Guid Id { get; set; }
    public string FullName { get; set; }
    public string FirstName { get; set; }
    public string LastName { get; set; }
    public string Position { get; set; }
    public string Phone { get; set; }
    public int? Age { get; set; }
    public PersonStatus Status { get; set; }
    public EducationLevel? EducationLevel { get; set; }
    public bool DidNotFinish { get; set; }
    public DateOnly? HiredOn { get; set; }
    public string UserName { get; set; }

    /// <summary>The account role this person's position allows, or null when they do not sign in (DEC-270).</summary>
    public string SignInRole { get; set; }

    public int CredentialCount { get; set; }

    /// <summary>The soonest expiry among the credentials that have one, expired ones included.</summary>
    public DateOnly? NextExpiry { get; set; }

    public bool HasExpired { get; set; }
    public bool HasExpiringSoon { get; set; }
}

public class PersonCredentialDto
{
    public Guid Id { get; set; }
    public Guid PersonId { get; set; }

    /// <summary>From the farm's list (Personnel › Licenses and certificates).</summary>
    public Guid CredentialTypeId { get; set; }

    /// <summary>Read only: the list entry's name.</summary>
    public string Name { get; set; }

    [StringLength(PersonCredential.MaxNumberLength)]
    public string Number { get; set; }

    [StringLength(PersonCredential.MaxIssuerLength)]
    public string IssuedBy { get; set; }

    public DateOnly? IssueDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }

    [StringLength(PersonCredential.MaxNotesLength)]
    public string Notes { get; set; }

    public bool IsExpired { get; set; }
    public bool IsExpiringSoon { get; set; }
    public int DocumentCount { get; set; }
}

/// <summary>One entry of the farm's list of licenses and certificates (DEC-244).</summary>
public class CredentialTypeDto
{
    public Guid Id { get; set; }

    [Required, StringLength(CredentialType.MaxNameLength)]
    public string Name { get; set; }

    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;

    /// <summary>Read only: how many people still working hold one.</summary>
    public int PeopleCount { get; set; }
}

/// <summary>The fields of a person the Owner edits (DEC-244).</summary>
public class SavePersonInput
{
    public Guid? Id { get; set; }
    public string RowVersion { get; set; }

    [Required, StringLength(Person.MaxNameLength)]
    public string FirstName { get; set; }

    [StringLength(Person.MaxNameLength)]
    public string MiddleName { get; set; }

    [Required, StringLength(Person.MaxNameLength)]
    public string LastName { get; set; }

    [StringLength(Person.MaxSuffixLength)]
    public string Suffix { get; set; }

    public DateOnly? BirthDate { get; set; }
    public Sex? Sex { get; set; }

    [StringLength(50), Capstone.Validation.PhilippinePhone]
    public string Phone { get; set; }

    [StringLength(Person.MaxAddressLength)]
    public string Address { get; set; }

    [StringLength(Person.MaxPositionLength)]
    public string Position { get; set; }

    public DateOnly? HiredOn { get; set; }

    public EducationLevel? EducationLevel { get; set; }

    [StringLength(Person.MaxSchoolLength)]
    public string School { get; set; }

    [StringLength(Person.MaxCourseLength)]
    public string Course { get; set; }

    public int? YearFinished { get; set; }
    public bool DidNotFinish { get; set; }

    [StringLength(Person.MaxNameLength * 2)]
    public string EmergencyName { get; set; }

    [StringLength(Person.MaxRelationshipLength)]
    public string EmergencyRelationship { get; set; }

    [StringLength(50), Capstone.Validation.PhilippinePhone]
    public string EmergencyPhone { get; set; }

    [StringLength(Person.MaxNotesLength)]
    public string Notes { get; set; }
}

/// <summary>What a person may change on their own profile (DEC-244): how to reach them and whom to call.</summary>
public class UpdateMyContactInput
{
    public string RowVersion { get; set; }

    [StringLength(50), Capstone.Validation.PhilippinePhone]
    public string Phone { get; set; }

    [StringLength(Person.MaxAddressLength)]
    public string Address { get; set; }

    [StringLength(Person.MaxNameLength * 2)]
    public string EmergencyName { get; set; }

    [StringLength(Person.MaxRelationshipLength)]
    public string EmergencyRelationship { get; set; }

    [StringLength(50), Capstone.Validation.PhilippinePhone]
    public string EmergencyPhone { get; set; }
}

public class PersonDto : SavePersonInput
{
    public string FullName { get; set; }
    public int? Age { get; set; }
    public PersonStatus Status { get; set; }
    public DateOnly? LeftOn { get; set; }
    public long? UserId { get; set; }
    public string UserName { get; set; }
    public string RoleName { get; set; }
    public bool AccountIsActive { get; set; }

    /// <summary>The account role this person's position allows, or null when they do not sign in (DEC-270).</summary>
    public string SignInRole { get; set; }
    public List<PersonCredentialDto> Credentials { get; set; } = new();

    /// <summary>The signed-in person may change everything (the Owner) or only their contact details (their own page).</summary>
    public bool CanEdit { get; set; }

    public bool CanEditContact { get; set; }
    public DateTime CreationTime { get; set; }
    public string RecordedBy { get; set; }
    public DateTime? LastModificationTime { get; set; }
    public string LastModifiedBy { get; set; }
}

public class SavePersonResultDto
{
    public Guid Id { get; set; }
    public List<WarningDto> Warnings { get; set; } = new();
}

public class SetPersonStatusInput
{
    public Guid Id { get; set; }
    public PersonStatus Status { get; set; }

    /// <summary>The last day worked, for Left.</summary>
    public DateOnly? LeftOn { get; set; }

    /// <summary>For Left: also turn off the person's sign-in account (DEC-248). Marking someone Active never turns it back on.</summary>
    public bool DeactivateAccount { get; set; }
}

public class LinkAccountInput
{
    public Guid PersonId { get; set; }

    /// <summary>The account to link, or null to unlink.</summary>
    public long? UserId { get; set; }
}

public class AccountChoiceDto
{
    public long Id { get; set; }
    public string UserName { get; set; }
    public string FullName { get; set; }
    public bool IsActive { get; set; }

    /// <summary>The person this account is linked to now, if any.</summary>
    public Guid? PersonId { get; set; }

    public string PersonName { get; set; }

    /// <summary>
    /// The account sits on a profile made automatically and never filled in (DEC-248): linking it to someone else moves it
    /// there and removes that profile.
    /// </summary>
    public bool OnPlaceholder { get; set; }

    /// <summary>The account's role; a person is linked only to an account of the role their position allows (DEC-270).</summary>
    public string RoleName { get; set; }
}

/// <summary>
/// Personnel profiles (DEC-244): everyone working on the farm, with their highest education and their licenses and certificates.
/// The Owner (Farm.Personnel) sees and edits everyone. A signed-in person sees their own profile and may change only their
/// phone, address and emergency contact. People are never deleted; one who leaves is marked Left.
/// </summary>
[AbpAuthorize]
public class PersonnelAppService : CapstoneAppServiceBase
{
    /// <summary>Offered in the Position field before the farm has its own; the farm can type any other.</summary>
    public static readonly string[] SuggestedPositions = { "Farm owner", "Farm manager", "Farm technician", "Caretaker", "Harvest helper", "Guard", "Cook", "Driver" };


    private readonly IRepository<Person, Guid> _people;
    private readonly IRepository<PersonCredential, Guid> _credentials;
    private readonly IRepository<CredentialType, Guid> _types;
    private readonly IRepository<Documents.StoredFile, Guid> _files;
    private readonly RoleManager _roleManager;

    public PersonnelAppService(IRepository<Person, Guid> people, IRepository<PersonCredential, Guid> credentials, IRepository<Documents.StoredFile, Guid> files,
        RoleManager roleManager, IRepository<CredentialType, Guid> types)
    {
        _types = types;
        _people = people;
        _credentials = credentials;
        _files = files;
        _roleManager = roleManager;
    }

    // ---------------------------------------------------------------- reading

    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task<List<PersonListDto>> GetAll(GetPeopleInput input)
    {
        await EnsureAccountsHavePeopleAsync();
        var today = await Farm.GetTodayAsync();
        var window = (await Farm.GetSettingsAsync()).DocumentExpiryAlertDays;
        var status = input?.Status;
        var people = await _people.GetAll().AsNoTracking().Where(p => status == null || p.Status == status)
            .OrderBy(p => p.LastName).ThenBy(p => p.FirstName).ToListAsync();
        var ids = people.Select(p => p.Id).ToList();
        var credentials = (await _credentials.GetAll().AsNoTracking().Where(c => ids.Contains(c.PersonId)).ToListAsync()).ToLookup(c => c.PersonId);
        var userIds = people.Where(p => p.UserId.HasValue).Select(p => p.UserId.Value).ToList();
        var userNames = await UserRepository.GetAll().AsNoTracking().Where(u => userIds.Contains(u.Id)).ToDictionaryAsync(u => u.Id, u => u.UserName);
        return people.Select(p =>
        {
            var mine = credentials[p.Id].ToList();
            var withExpiry = mine.Where(c => c.ExpiryDate.HasValue).ToList();
            return new PersonListDto
            {
                Id = p.Id, FullName = p.FullName, FirstName = p.FirstName, LastName = p.LastName, Position = p.Position, Phone = p.Phone,
                Age = p.AgeOn(today), Status = p.Status, EducationLevel = p.EducationLevel, DidNotFinish = p.DidNotFinish, HiredOn = p.HiredOn,
                UserName = p.UserId.HasValue && userNames.TryGetValue(p.UserId.Value, out var u) ? u : null,
                SignInRole = AccountPosition.RoleFor(p.Position),
                CredentialCount = mine.Count,
                NextExpiry = withExpiry.Count > 0 ? withExpiry.Min(c => c.ExpiryDate) : null,
                HasExpired = mine.Any(c => c.IsExpiredOn(today)),
                HasExpiringSoon = mine.Any(c => IsExpiringSoon(c, today, window)),
            };
        }).ToList();
    }

    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task<PersonDto> Get(Guid id)
    {
        var p = await _people.GetAll().AsNoTracking().FirstOrDefaultAsync(x => x.Id == id)
                ?? throw new UserFriendlyException("This person was not found. Open People to see everyone.");
        return await MapAsync(p, canEdit: true);
    }

    /// <summary>The signed-in person's own profile, or null when the farm has not recorded one (DEC-244).</summary>
    public virtual async Task<PersonDto> GetMine()
    {
        await EnsureAccountsHavePeopleAsync();
        var userId = AbpSession.GetUserId();
        var p = await _people.GetAll().AsNoTracking().FirstOrDefaultAsync(x => x.UserId == userId);
        return p == null ? null : await MapAsync(p, canEdit: await IsGrantedAsync(PermissionNames.Personnel));
    }

    /// <summary>Positions for the Position field: the farm's own first, then the suggestions it has not used.</summary>
    public virtual async Task<List<string>> GetPositions()
    {
        // DEC-272: the two positions that sign in come first; the rest once each, ignoring case, in order.
        var used = await _people.GetAll().Where(p => p.Position != null).Select(p => p.Position).Distinct().ToListAsync();
        var others = used.Concat(SuggestedPositions)
            .Where(x => !string.IsNullOrWhiteSpace(x) && !AccountPosition.CanSignIn(x))
            .Select(x => x.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(x => x, StringComparer.OrdinalIgnoreCase);
        return new[] { AccountPosition.Owner, AccountPosition.Technician }.Concat(others).ToList();
    }

    /// <summary>The farm's list of licenses and certificates (DEC-244), in its order, removed ones last.</summary>
    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task<List<CredentialTypeDto>> GetCredentialTypes()
    {
        await EnsureDefaultCredentialTypesAsync();
        var held = await (from c in _credentials.GetAll()
                          join p in _people.GetAll() on c.PersonId equals p.Id
                          where p.Status == PersonStatus.Active
                          group c by c.CredentialTypeId into g
                          select new { g.Key, N = g.Select(x => x.PersonId).Distinct().Count() }).ToDictionaryAsync(x => x.Key, x => x.N);
        var types = await _types.GetAll().AsNoTracking().OrderByDescending(t => t.IsActive).ThenBy(t => t.SortOrder).ThenBy(t => t.Name).ToListAsync();
        return types.Select(t => new CredentialTypeDto
        {
            Id = t.Id, Name = t.Name, SortOrder = t.SortOrder, IsActive = t.IsActive, PeopleCount = held.TryGetValue(t.Id, out var n) ? n : 0,
        }).ToList();
    }

    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task<Guid> CreateCredentialType(CredentialTypeDto input)
    {
        var name = NameText.Tidy(input.Name);
        await EnsureUniqueTypeNameAsync(name, null);
        var sortOrder = (await _types.GetAll().MaxAsync(t => (int?)t.SortOrder) ?? 0) + 1;
        return await _types.InsertAndGetIdAsync(new CredentialType { Name = name, SortOrder = sortOrder, IsActive = true });
    }

    /// <summary>Renames, reorders, removes or restores an entry. A removed one is not offered for new records; people keep theirs.</summary>
    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task UpdateCredentialType(CredentialTypeDto input)
    {
        var type = await _types.FirstOrDefaultAsync(t => t.Id == input.Id) ?? throw new UserFriendlyException("This entry was not found. Reload the list.");
        var name = NameText.Tidy(input.Name);
        await EnsureUniqueTypeNameAsync(name, type.Id);
        type.Name = name;
        type.SortOrder = input.SortOrder;
        type.IsActive = input.IsActive;
    }

    /// <summary>The farm's sign-in accounts, to link one to a person.</summary>
    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task<List<AccountChoiceDto>> GetAccounts()
    {
        var linked = await _people.GetAll().AsNoTracking().Where(p => p.UserId != null).ToListAsync();
        var ids = linked.Select(p => p.Id).ToList();
        var holding = (await _credentials.GetAll().Where(c => ids.Contains(c.PersonId)).Select(c => c.PersonId).Distinct().ToListAsync()).ToHashSet();
        var links = linked.ToDictionary(p => p.UserId.Value);
        var users = await UserRepository.GetAll().AsNoTracking().Include(u => u.Roles).OrderBy(u => u.Name).ThenBy(u => u.Surname).ToListAsync();
        var roles = await _roleManager.Roles.AsNoTracking().ToDictionaryAsync(r => r.Id, r => r.Name);
        return users.Select(u =>
        {
            var p = links.TryGetValue(u.Id, out var x) ? x : null;
            return new AccountChoiceDto
            {
                Id = u.Id, UserName = u.UserName, FullName = $"{u.Name} {u.Surname}".Trim(), IsActive = u.IsActive,
                PersonId = p?.Id, PersonName = p?.FullName, OnPlaceholder = p != null && p.IsUntouched(holding.Contains(p.Id)),
                RoleName = u.Roles.Select(r => roles.TryGetValue(r.RoleId, out var n) ? n : null).FirstOrDefault(n => n != null),
            };
        }).ToList();
    }

    // ---------------------------------------------------------------- the Owner's changes

    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task<SavePersonResultDto> Save(SavePersonInput input)
    {
        var today = await Farm.GetTodayAsync();
        var warnings = await CheckAsync(input, today);
        Person p;
        if (input.Id.HasValue)
        {
            p = await _people.FirstOrDefaultAsync(x => x.Id == input.Id.Value) ?? throw new UserFriendlyException("This person was not found.");
            Production.Concurrency.Check(p.RowVersion, input.RowVersion);
            if (p.LeftOn.HasValue && input.HiredOn.HasValue && input.HiredOn.Value > p.LeftOn.Value)
            {
                throw new UserFriendlyException("The date hired cannot be after the day this person left.");
            }
        }
        else
        {
            p = new Person { Id = Guid.NewGuid() };
        }

        // DEC-270: a person with an account keeps the position their role gives; the role is changed under Users.
        if (p.UserId.HasValue)
        {
            var role = await RoleOfAsync(p.UserId.Value);
            if (role != null && AccountPosition.RoleFor(input.Position) != role)
            {
                throw new UserFriendlyException($"{p.FullName} signs in as a {AccountPosition.RoleLabel(role)}, so the position stays {AccountPosition.PositionFor(role)}. Change the role under Users, or unlink the account first.");
            }
        }

        p.FirstName = NameText.Tidy(input.FirstName);
        p.MiddleName = Tidy(input.MiddleName);
        p.LastName = NameText.Tidy(input.LastName);
        p.Suffix = Tidy(input.Suffix);
        p.BirthDate = input.BirthDate;
        p.Sex = input.Sex;
        p.Position = await CanonicalPositionAsync(input.Position, p.Id);
        p.HiredOn = input.HiredOn;
        p.EducationLevel = input.EducationLevel;
        var schooled = input.EducationLevel.HasValue && input.EducationLevel != EducationLevel.None;
        p.School = schooled ? Tidy(input.School) : null;
        p.Course = schooled ? Tidy(input.Course) : null;
        p.YearFinished = schooled && !input.DidNotFinish ? input.YearFinished : null;
        p.DidNotFinish = schooled && input.DidNotFinish;
        p.Notes = Tidy(input.Notes);
        p.IsPlaceholder = false;
        ApplyContact(p, input.Phone, input.Address, input.EmergencyName, input.EmergencyRelationship, input.EmergencyPhone);

        if (!input.Id.HasValue)
        {
            await _people.InsertAsync(p);
        }

        await SyncAccountNameAsync(p);
        await CurrentUnitOfWork.SaveChangesAsync();
        return new SavePersonResultDto { Id = p.Id, Warnings = warnings };
    }

    /// <summary>Marks a person Left (with their last day) or Active again. People are never deleted (DEC-35).</summary>
    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task SetStatus(SetPersonStatusInput input)
    {
        var p = await _people.FirstOrDefaultAsync(x => x.Id == input.Id) ?? throw new UserFriendlyException("This person was not found.");
        if (!Enum.IsDefined(input.Status))
        {
            throw new UserFriendlyException("Choose Active or Left.");
        }

        if (input.Status == PersonStatus.Left)
        {
            var leftOn = input.LeftOn ?? await Farm.GetTodayAsync();
            if (leftOn > await Farm.GetTodayAsync())
            {
                throw new UserFriendlyException("The last day cannot be in the future.");
            }

            if (p.HiredOn.HasValue && leftOn < p.HiredOn.Value)
            {
                throw new UserFriendlyException($"The last day cannot be before the date hired ({p.HiredOn:MMM d, yyyy}).");
            }

            if (p.UserId == AbpSession.UserId)
            {
                throw new UserFriendlyException("You cannot mark yourself as left.");
            }

            if (input.DeactivateAccount && p.UserId.HasValue)
            {
                await DeactivateAccountAsync(p.UserId.Value);
            }

            p.Status = PersonStatus.Left;
            p.LeftOn = leftOn;
        }
        else
        {
            p.Status = PersonStatus.Active;
            p.LeftOn = null;
        }
    }

    /// <summary>
    /// Links a sign-in account to a person, or unlinks it. One person per account (DEC-248). An account sitting on a profile
    /// made automatically and never filled in moves to this person, and that profile is removed; one on a real profile is refused.
    /// </summary>
    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task LinkAccount(LinkAccountInput input)
    {
        var p = await _people.FirstOrDefaultAsync(x => x.Id == input.PersonId) ?? throw new UserFriendlyException("This person was not found.");
        if (input.UserId.HasValue && input.UserId != p.UserId)
        {
            var user = await UserRepository.FirstOrDefaultAsync(input.UserId.Value) ?? throw new UserFriendlyException("This account was not found.");
            if (p.UserId.HasValue)
            {
                throw new UserFriendlyException($"{p.FullName} already signs in with another account. Unlink it first.");
            }

            // DEC-270: only a Farm owner or Farm technician signs in, with the role their position gives.
            var allowed = AccountPosition.RoleFor(p.Position) ?? throw new UserFriendlyException(AccountPosition.CannotSignInMessage(p.FullName, p.Position));
            var role = await RoleOfAsync(user.Id);
            if (role != allowed)
            {
                throw new UserFriendlyException($"{user.UserName} signs in as a {AccountPosition.RoleLabel(role)}, but {p.FullName} is a {AccountPosition.PositionFor(allowed)}. Choose an account with that role, or change the role under Users.");
            }

            var other = await _people.FirstOrDefaultAsync(x => x.UserId == user.Id && x.Id != p.Id);
            if (other != null)
            {
                if (!other.IsUntouched(await _credentials.GetAll().AnyAsync(c => c.PersonId == other.Id)))
                {
                    throw new UserFriendlyException($"The account {user.UserName} is already linked to {other.FullName}, whose profile has details filled in. Unlink it there first.");
                }

                other.UserId = null;
                other.Notes = $"Made automatically for the account {user.UserName}, which was then linked to {p.FullName}.";
                await CurrentUnitOfWork.SaveChangesAsync();
                await _people.DeleteAsync(other);
            }
        }

        p.UserId = input.UserId;
        await SyncAccountNameAsync(p);
        await CurrentUnitOfWork.SaveChangesAsync();
    }

    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task<Guid> SaveCredential(PersonCredentialDto input)
    {
        var type = await _types.FirstOrDefaultAsync(t => t.Id == input.CredentialTypeId)
                   ?? throw new UserFriendlyException("Choose the license or certificate from the list.");

        if (input.IssueDate.HasValue && input.IssueDate.Value > await Farm.GetTodayAsync())
        {
            throw new UserFriendlyException("The issue date cannot be in the future.");
        }

        if (input.IssueDate.HasValue && input.ExpiryDate.HasValue && input.ExpiryDate.Value < input.IssueDate.Value)
        {
            throw new UserFriendlyException("The expiry date cannot be before the issue date.");
        }

        PersonCredential c;
        if (input.Id != Guid.Empty)
        {
            c = await _credentials.FirstOrDefaultAsync(x => x.Id == input.Id) ?? throw new UserFriendlyException("This license or certificate was removed.");
            if (!type.IsActive && c.CredentialTypeId != type.Id)
            {
                throw new UserFriendlyException($"{type.Name} was removed from the list. Choose another, or restore it under Personnel › Licenses and certificates.");
            }
        }
        else
        {
            if (!await _people.GetAll().AnyAsync(p => p.Id == input.PersonId))
            {
                throw new UserFriendlyException("This person was not found.");
            }

            if (!type.IsActive)
            {
                throw new UserFriendlyException($"{type.Name} was removed from the list. Choose another, or restore it under Personnel › Licenses and certificates.");
            }

            c = new PersonCredential { Id = Guid.NewGuid(), PersonId = input.PersonId };
            await _credentials.InsertAsync(c);
        }

        c.CredentialTypeId = type.Id;
        c.Number = Tidy(input.Number);
        c.IssuedBy = Tidy(input.IssuedBy);
        c.IssueDate = input.IssueDate;
        c.ExpiryDate = input.ExpiryDate;
        c.Notes = Tidy(input.Notes);
        var holder = await _people.FirstOrDefaultAsync(x => x.Id == c.PersonId);
        if (holder != null)
        {
            holder.IsPlaceholder = false;
        }

        await CurrentUnitOfWork.SaveChangesAsync();
        return c.Id;
    }

    /// <summary>Removes a license or certificate entered by mistake; the activity log keeps it.</summary>
    [AbpAuthorize(PermissionNames.Personnel)]
    public virtual async Task RemoveCredential(EntityDto<Guid> input)
    {
        var c = await _credentials.FirstOrDefaultAsync(x => x.Id == input.Id);
        if (c != null)
        {
            await _credentials.DeleteAsync(c);
        }
    }

    // ---------------------------------------------------------------- the person's own changes

    /// <summary>The signed-in person updates how to reach them and whom to call (DEC-244). Everything else is the Owner's.</summary>
    public virtual async Task UpdateMine(UpdateMyContactInput input)
    {
        var userId = AbpSession.GetUserId();
        var p = await _people.FirstOrDefaultAsync(x => x.UserId == userId)
                ?? throw new UserFriendlyException("The farm has not recorded your profile yet. Ask the Farm Owner to add you under Personnel.");
        Production.Concurrency.Check(p.RowVersion, input.RowVersion);
        p.IsPlaceholder = false;
        ApplyContact(p, input.Phone, input.Address, input.EmergencyName, input.EmergencyRelationship, input.EmergencyPhone);
    }

    // ---------------------------------------------------------------- helpers

    /// <summary>
    /// The profile made for an account that has no person (DEC-248): its name, the position from its role, and marked as a
    /// placeholder until someone fills it in or links the account to the right person.
    /// </summary>
    public static Person PlaceholderFor(Authorization.Users.User u, bool isOwner) => new()
    {
        Id = Guid.NewGuid(), UserId = u.Id, IsPlaceholder = true,
        FirstName = string.IsNullOrWhiteSpace(u.Name) ? u.UserName : u.Name.Trim(),
        LastName = string.IsNullOrWhiteSpace(u.Surname) ? "-" : u.Surname.Trim(),
        Position = isOwner ? AccountPosition.Owner : AccountPosition.Technician,
        Status = u.IsActive ? PersonStatus.Active : PersonStatus.Left,
    };

    /// <summary>
    /// The position as the farm already writes it (DEC-272): "farm technician" is stored as "Farm technician", and a
    /// position someone else already has, or one of the suggestions, keeps that spelling, so the list never holds the same
    /// job twice.
    /// </summary>
    private async Task<string> CanonicalPositionAsync(string position, Guid personId)
    {
        var text = Tidy(position);
        if (text == null)
        {
            return null;
        }

        var role = AccountPosition.RoleFor(text);
        if (role != null)
        {
            return AccountPosition.PositionFor(role);
        }

        var lower = text.ToLower();
        var used = await _people.GetAll().AsNoTracking()
            .Where(x => x.Id != personId && x.Position != null && x.Position.ToLower() == lower)
            .Select(x => x.Position).FirstOrDefaultAsync();
        return used ?? SuggestedPositions.FirstOrDefault(x => x.Equals(text, StringComparison.OrdinalIgnoreCase)) ?? text;
    }

    /// <summary>
    /// The account's name follows its person's (DEC-272). Batches, logs and Users show the account's name, People shows the
    /// person's, so the two are kept the same; Users › Edit changes the person's name in the same way.
    /// </summary>
    private async Task SyncAccountNameAsync(Person p)
    {
        if (!p.UserId.HasValue)
        {
            return;
        }

        var user = await UserManager.GetUserByIdAsync(p.UserId.Value);
        if (user.Name == p.FirstName && user.Surname == p.LastName)
        {
            return;
        }

        user.Name = p.FirstName;
        user.Surname = p.LastName;
        CheckErrors(await UserManager.UpdateAsync(user));
    }

    /// <summary>Turns off a sign-in account, with the same rules as Users (never your own, never the last active Farm Owner).</summary>
    private async Task DeactivateAccountAsync(long userId)
    {
        var user = await UserManager.GetUserByIdAsync(userId);
        if (!user.IsActive)
        {
            return;
        }

        if (user.Id == AbpSession.UserId)
        {
            throw new UserFriendlyException("You cannot deactivate your own account.");
        }

        if ((await UserManager.GetRolesAsync(user)).Contains(StaticRoleNames.Tenants.FarmOwner))
        {
            await Farms.FarmOwners.EnsureAnotherActiveAsync(_roleManager, UserRepository, user.Id);
        }

        user.IsActive = false;
        CheckErrors(await UserManager.UpdateAsync(user));
    }

    /// <summary>
    /// Every sign-in account of the farm has a person (DEC-244): an account without one, made before Users created the
    /// profile itself (DEC-248), gets a placeholder the first time People or My account is opened. From then on the
    /// two names are kept the same (DEC-272).
    /// </summary>
    private async Task EnsureAccountsHavePeopleAsync()
    {
        var linked = _people.GetAll().Where(p => p.UserId != null).Select(p => p.UserId.Value);
        var missing = await UserRepository.GetAll().Include(u => u.Roles).Where(u => !linked.Contains(u.Id)).ToListAsync();
        if (missing.Count == 0)
        {
            return;
        }

        var ownerRole = await _roleManager.Roles.Where(r => r.Name == StaticRoleNames.Tenants.FarmOwner).Select(r => (int?)r.Id).FirstOrDefaultAsync();
        foreach (var u in missing)
        {
            await _people.InsertAsync(PlaceholderFor(u, u.Roles.Any(r => r.RoleId == ownerRole)));
        }

        await CurrentUnitOfWork.SaveChangesAsync();
    }

    private async Task<List<WarningDto>> CheckAsync(SavePersonInput input, DateOnly today)
    {
        var warnings = new List<WarningDto>();
        if (string.IsNullOrWhiteSpace(input.FirstName) || string.IsNullOrWhiteSpace(input.LastName))
        {
            throw new UserFriendlyException("Enter the first and last name.");
        }

        if (input.Sex.HasValue && !Enum.IsDefined(input.Sex.Value))
        {
            throw new UserFriendlyException("Choose Male, Female or Prefer not to say.");
        }

        if (input.EducationLevel.HasValue && !Enum.IsDefined(input.EducationLevel.Value))
        {
            throw new UserFriendlyException("Choose the highest education from the list.");
        }

        if (input.BirthDate.HasValue)
        {
            if (input.BirthDate.Value > today || input.BirthDate.Value.Year < 1900)
            {
                throw new UserFriendlyException("Check the birthdate.");
            }

            var age = Person.AgeOf(input.BirthDate, today).Value;
            if (age < Person.MinimumAge)
            {
                throw new UserFriendlyException($"This birthdate makes the person {age}. Children below {Person.MinimumAge} cannot be employed (RA 9231). Check the birthdate.");
            }

            if (age < Person.AdultAge)
            {
                warnings.Add(new WarningDto
                {
                    Kind = "Minor",
                    Message = $"This person is {age}, under {Person.AdultAge}. Minors may not do hazardous work, such as handling chemicals or night work (RA 9231).",
                });
            }
        }

        if (input.HiredOn.HasValue && input.HiredOn.Value > today)
        {
            throw new UserFriendlyException("The date hired cannot be in the future.");
        }

        if (input.HiredOn.HasValue && input.BirthDate.HasValue && Person.AgeOf(input.BirthDate, input.HiredOn.Value) < Person.MinimumAge)
        {
            throw new UserFriendlyException($"The person was below {Person.MinimumAge} on the date hired. Check the birthdate and the date hired.");
        }

        if (input.YearFinished.HasValue && (input.YearFinished.Value < 1940 || input.YearFinished.Value > today.Year))
        {
            throw new UserFriendlyException($"The year finished must be between 1940 and {today.Year}.");
        }

        if (input.YearFinished.HasValue && input.BirthDate.HasValue && input.YearFinished.Value < input.BirthDate.Value.Year + 5)
        {
            throw new UserFriendlyException("The year finished is too close to the birth year. Check both.");
        }

        return await Task.FromResult(warnings);
    }

    /// <summary>The account's farm role: FarmOwner or FarmTechnician, or null if it has neither.</summary>
    private async Task<string> RoleOfAsync(long userId)
    {
        var roleIds = await UserRepository.GetAll().Where(u => u.Id == userId).SelectMany(u => u.Roles.Select(r => r.RoleId)).ToListAsync();
        return await _roleManager.Roles.Where(r => roleIds.Contains(r.Id)).Select(r => r.Name).FirstOrDefaultAsync();
    }

    private static void ApplyContact(Person p, string phone, string address, string emergencyName, string emergencyRelationship, string emergencyPhone)
    {
        p.Phone = Tidy(phone);
        p.Address = Tidy(address);
        p.EmergencyName = Tidy(emergencyName);
        p.EmergencyRelationship = Tidy(emergencyRelationship);
        p.EmergencyPhone = Tidy(emergencyPhone);
    }

    private async Task<PersonDto> MapAsync(Person p, bool canEdit)
    {
        var today = await Farm.GetTodayAsync();
        var window = (await Farm.GetSettingsAsync()).DocumentExpiryAlertDays;
        var credentials = await _credentials.GetAll().AsNoTracking().Include(c => c.CredentialType).Where(c => c.PersonId == p.Id)
            .OrderBy(c => c.ExpiryDate == null).ThenBy(c => c.ExpiryDate).ThenBy(c => c.CredentialType.Name).ToListAsync();
        var credentialIds = credentials.Select(c => c.Id).ToList();
        var docCounts = await _files.GetAll().Where(f => f.OwnerType == Documents.DocumentOwnerType.PersonCredential && credentialIds.Contains(f.OwnerId))
            .GroupBy(f => f.OwnerId).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N);
        var user = p.UserId.HasValue ? await UserRepository.GetAll().AsNoTracking().Include(u => u.Roles).FirstOrDefaultAsync(u => u.Id == p.UserId.Value) : null;
        string roleName = null;
        if (user != null)
        {
            var roleIds = user.Roles.Select(r => r.RoleId).ToList();
            roleName = await _roleManager.Roles.Where(r => roleIds.Contains(r.Id)).Select(r => r.Name).FirstOrDefaultAsync();
        }

        var names = await GetUserNamesAsync(new[] { p.CreatorUserId, p.LastModifierUserId });
        var own = p.UserId.HasValue && p.UserId == AbpSession.UserId;
        return new PersonDto
        {
            Id = p.Id, RowVersion = Production.Concurrency.Encode(p.RowVersion),
            FirstName = p.FirstName, MiddleName = p.MiddleName, LastName = p.LastName, Suffix = p.Suffix, FullName = p.FullName,
            BirthDate = p.BirthDate, Age = p.AgeOn(today), Sex = p.Sex, Phone = p.Phone, Address = p.Address,
            Position = p.Position, HiredOn = p.HiredOn, Status = p.Status, LeftOn = p.LeftOn,
            EducationLevel = p.EducationLevel, School = p.School, Course = p.Course, YearFinished = p.YearFinished, DidNotFinish = p.DidNotFinish,
            EmergencyName = p.EmergencyName, EmergencyRelationship = p.EmergencyRelationship, EmergencyPhone = p.EmergencyPhone, Notes = p.Notes,
            UserId = p.UserId, UserName = user?.UserName, RoleName = roleName, AccountIsActive = user?.IsActive ?? false,
            SignInRole = AccountPosition.RoleFor(p.Position),
            Credentials = credentials.Select(c => new PersonCredentialDto
            {
                Id = c.Id, PersonId = c.PersonId, CredentialTypeId = c.CredentialTypeId, Name = c.CredentialType?.Name, Number = c.Number, IssuedBy = c.IssuedBy, IssueDate = c.IssueDate, ExpiryDate = c.ExpiryDate,
                Notes = c.Notes, IsExpired = c.IsExpiredOn(today), IsExpiringSoon = IsExpiringSoon(c, today, window),
                DocumentCount = docCounts.TryGetValue(c.Id, out var n) ? n : 0,
            }).ToList(),
            CanEdit = canEdit, CanEditContact = canEdit || own,
            CreationTime = p.CreationTime, RecordedBy = NameOf(names, p.CreatorUserId),
            LastModificationTime = p.LastModificationTime, LastModifiedBy = NameOf(names, p.LastModifierUserId),
        };
    }

    /// <summary>A farm starts with the common licenses and certificates; made on first use, so every farm gets them without a migration.</summary>
    private async Task EnsureDefaultCredentialTypesAsync()
    {
        if (await _types.GetAll().AnyAsync())
        {
            return;
        }

        var order = 1;
        foreach (var name in CredentialType.Defaults)
        {
            await _types.InsertAsync(new CredentialType { Name = name, SortOrder = order++, IsActive = true });
        }

        await CurrentUnitOfWork.SaveChangesAsync();
    }

    private async Task EnsureUniqueTypeNameAsync(string name, Guid? exceptId)
    {
        if (string.IsNullOrEmpty(name))
        {
            throw new UserFriendlyException("Enter a name, such as TESDA Aquaculture NC II.");
        }

        var clash = await _types.GetAll().Where(t => t.Name == name && t.Id != exceptId).Select(t => (bool?)t.IsActive).FirstOrDefaultAsync();
        if (clash.HasValue)
        {
            throw new UserFriendlyException(NameText.Taken("The entry", name, !clash.Value));
        }
    }

    private static bool IsExpiringSoon(PersonCredential c, DateOnly today, int window) =>
        c.ExpiryDate.HasValue && c.ExpiryDate.Value >= today && c.ExpiryDate.Value <= today.AddDays(window);

    private static string Tidy(string text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
