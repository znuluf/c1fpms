using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Runtime.Session;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Authorization.Roles;
using Capstone.Authorization.Users;
using Capstone.Farms.Dto;
using Capstone.Personnel;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Farms;

/// <summary>Farm Owner management of Owner and Technician accounts (Ref 1.3, AC-02). Accounts are never deleted.</summary>
[AbpAuthorize(PermissionNames.FarmUsers)]
public class FarmUserAppService : CapstoneAppServiceBase
{
    private readonly FarmProvisioningManager _provisioning;
    private readonly RoleManager _roleManager;
    private readonly AccountNameGenerator _names;
    private readonly IRepository<Person, Guid> _people;

    public FarmUserAppService(FarmProvisioningManager provisioning, RoleManager roleManager, AccountNameGenerator names, IRepository<Person, Guid> people)
    {
        _people = people;
        _provisioning = provisioning;
        _roleManager = roleManager;
        _names = names;
    }

    public virtual async Task<List<FarmUserDto>> GetAll()
    {
        var users = await UserRepository.GetAll().AsNoTracking().Include(u => u.Roles).OrderBy(u => u.Name).ThenBy(u => u.Surname).ToListAsync();
        var roles = await _roleManager.Roles.AsNoTracking().ToDictionaryAsync(r => r.Id, r => r.Name);
        var people = await _people.GetAll().Where(p => p.UserId != null).ToDictionaryAsync(p => p.UserId.Value, p => p.Id);
        var now = DateTime.UtcNow;
        return users.Select(u => new FarmUserDto
        {
            Id = u.Id,
            PersonId = people.TryGetValue(u.Id, out var personId) ? personId : null,
            UserName = u.UserName,
            Name = u.Name,
            Surname = u.Surname,
            EmailAddress = FarmProvisioningManager.ShownEmail(u.EmailAddress),
            RoleName = u.Roles.Select(r => roles.TryGetValue(r.RoleId, out var n) ? n : null).FirstOrDefault(n => n != null),
            IsActive = u.IsActive,
            IsLockedOut = u.LockoutEndDateUtc.HasValue && u.LockoutEndDateUtc.Value > now,
            MustChangePassword = u.ShouldChangePasswordOnNextLogin,
            CreationTime = u.CreationTime,
            IsCurrentUser = u.Id == AbpSession.UserId,
        }).ToList();
    }

    /// <summary>
    /// Suggested username for a new account in this farm: first initial and surname, with 2, 3 and so on when taken
    /// (DEC-75). The form fills it in; the Owner can change it before saving.
    /// </summary>
    public virtual async Task<SuggestedUserNameDto> GetSuggestedUserName(GetSuggestedUserNameInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Name) && string.IsNullOrWhiteSpace(input.Surname))
        {
            return new SuggestedUserNameDto();
        }

        return new SuggestedUserNameDto { UserName = await _names.SuggestUserNameAsync(AbpSession.GetTenantId(), input.Name, input.Surname) };
    }

    public virtual async Task<FarmUserDto> Create(CreateFarmUserInput input)
    {
        FarmProvisioningManager.EnsureFarmRole(input.RoleName);
        Person person = null;
        if (input.PersonId.HasValue)
        {
            person = await _people.FirstOrDefaultAsync(p => p.Id == input.PersonId.Value) ?? throw new UserFriendlyException("This person was not found on the People list.");
            if (person.UserId.HasValue)
            {
                throw new UserFriendlyException($"{person.FirstName} {person.LastName} already has an account.");
            }

            if (person.Status == PersonStatus.Left)
            {
                throw new UserFriendlyException($"{person.FirstName} {person.LastName} is marked Left. Mark them Active on their page first.");
            }

            // DEC-270: only a Farm owner or Farm technician signs in, and the role follows their position.
            input.RoleName = AccountPosition.RoleFor(person.Position)
                ?? throw new UserFriendlyException(AccountPosition.CannotSignInMessage($"{person.FirstName} {person.LastName}", person.Position));
        }

        var user = await _provisioning.CreateFarmUserAsync(AbpSession.GetTenantId(), input.Name, input.Surname, input.UserName,
            input.EmailAddress, input.TemporaryPassword, input.RoleName, mustChangePassword: true);
        // Every account belongs to one person (DEC-248): the chosen one, or a profile made now from the account's name.
        if (person != null)
        {
            person.UserId = user.Id;
        }
        else
        {
            await _people.InsertAsync(PersonnelAppService.PlaceholderFor(user, input.RoleName == StaticRoleNames.Tenants.FarmOwner));
        }

        await CurrentUnitOfWork.SaveChangesAsync();

        return (await GetAll()).First(u => u.Id == user.Id);
    }

    public virtual async Task Update(UpdateFarmUserInput input)
    {
        FarmProvisioningManager.EnsureFarmRole(input.RoleName);
        var user = await UserManager.GetUserByIdAsync(input.Id);
        var currentRoles = await UserManager.GetRolesAsync(user);
        if (user.Id == AbpSession.UserId && input.RoleName != StaticRoleNames.Tenants.FarmOwner)
        {
            throw new UserFriendlyException("You cannot remove your own Farm Owner role.");
        }

        if (currentRoles.Contains(StaticRoleNames.Tenants.FarmOwner) && input.RoleName != StaticRoleNames.Tenants.FarmOwner)
        {
            await EnsureAnotherActiveOwnerAsync(user.Id);
        }

        user.Name = input.Name.Trim();
        user.Surname = input.Surname.Trim();
        user.EmailAddress = FarmProvisioningManager.EmailOrPlaceholder(input.EmailAddress, user.UserName, AbpSession.GetTenantId());
        user.SetNormalizedNames();
        CheckErrors(await UserManager.UpdateAsync(user));
        CheckErrors(await UserManager.SetRolesAsync(user, new[] { input.RoleName }));

        // DEC-270: the person's position follows the account's role. DEC-272: so does their name.
        var person = await _people.FirstOrDefaultAsync(p => p.UserId == user.Id);
        if (person != null)
        {
            if (AccountPosition.RoleFor(person.Position) != input.RoleName)
            {
                person.Position = AccountPosition.PositionFor(input.RoleName);
            }

            person.FirstName = user.Name;
            person.LastName = user.Surname;
        }
    }

    /// <summary>Deactivates or reactivates an account (deactivation instead of deletion keeps authorship, D-25).</summary>
    public virtual async Task SetActive(SetUserActiveInput input)
    {
        var user = await UserManager.GetUserByIdAsync(input.Id);
        if (!input.IsActive)
        {
            if (user.Id == AbpSession.UserId)
            {
                throw new UserFriendlyException("You cannot deactivate your own account.");
            }

            if ((await UserManager.GetRolesAsync(user)).Contains(StaticRoleNames.Tenants.FarmOwner))
            {
                await EnsureAnotherActiveOwnerAsync(user.Id);
            }
        }
        else
        {
            // DEC-272: someone who has left the farm does not sign in again until People marks them Active.
            var person = await _people.FirstOrDefaultAsync(p => p.UserId == user.Id);
            if (person?.Status == PersonStatus.Left)
            {
                throw new UserFriendlyException($"{person.FullName} is marked Left on People. Mark them Active on their page first, then turn the account on.");
            }
        }

        user.IsActive = input.IsActive;
        CheckErrors(await UserManager.UpdateAsync(user));
    }

    /// <summary>Issues a temporary password, unlocks the account and forces a change at next sign-in.</summary>
    public virtual async Task ResetPassword(ResetFarmUserPasswordInput input)
    {
        var user = await UserManager.GetUserByIdAsync(input.Id);
        await UserManager.InitializeOptionsAsync(AbpSession.TenantId);
        CheckErrors(await UserManager.ChangePasswordAsync(user, input.TemporaryPassword));
        user.ShouldChangePasswordOnNextLogin = true;
        user.LockoutEndDateUtc = null;
        user.AccessFailedCount = 0;
        CheckErrors(await UserManager.UpdateAsync(user));
    }

    private Task EnsureAnotherActiveOwnerAsync(long exceptUserId) => FarmOwners.EnsureAnotherActiveAsync(_roleManager, UserRepository, exceptUserId);
}
