using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization.Roles;
using Capstone.Authorization.Users;
using Microsoft.EntityFrameworkCore;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Farms;

/// <summary>Rules shared by Users and People when an account is turned off or loses the Farm Owner role.</summary>
internal static class FarmOwners
{
    /// <summary>A farm keeps at least one active Farm Owner: refuses when <paramref name="exceptUserId"/> is the last one.</summary>
    public static async Task EnsureAnotherActiveAsync(RoleManager roleManager, IRepository<User, long> users, long exceptUserId)
    {
        var ownerRole = await roleManager.Roles.FirstAsync(r => r.Name == StaticRoleNames.Tenants.FarmOwner);
        var others = await users.GetAll()
            .Where(u => u.Id != exceptUserId && u.IsActive && u.Roles.Any(r => r.RoleId == ownerRole.Id))
            .AnyAsync();
        if (!others)
        {
            throw new UserFriendlyException("A farm must keep at least one active Farm Owner.");
        }
    }
}
