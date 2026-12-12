using Capstone.Authorization.Roles;
using System;

namespace Capstone.Personnel;

/// <summary>
/// Who can sign in (DEC-270): only a person whose position is Farm owner or Farm technician, and their account's role
/// follows that position. The position is free text, so it is matched trimmed and ignoring case.
/// </summary>
public static class AccountPosition
{
    public const string Owner = "Farm owner";
    public const string Technician = "Farm technician";

    /// <summary>The account role for a position, or null when people in that position do not sign in.</summary>
    public static string RoleFor(string position)
    {
        var p = position?.Trim();
        if (string.Equals(p, Owner, StringComparison.OrdinalIgnoreCase))
        {
            return StaticRoleNames.Tenants.FarmOwner;
        }

        return string.Equals(p, Technician, StringComparison.OrdinalIgnoreCase) ? StaticRoleNames.Tenants.FarmTechnician : null;
    }

    /// <summary>The position that goes with an account role.</summary>
    public static string PositionFor(string role) => role == StaticRoleNames.Tenants.FarmOwner ? Owner : Technician;

    public static bool CanSignIn(string position) => RoleFor(position) != null;

    /// <summary>"Farm Owner" or "Farm Technician", as the role reads in messages.</summary>
    public static string RoleLabel(string role) => role == StaticRoleNames.Tenants.FarmOwner ? "Farm Owner" : "Farm Technician";

    /// <summary>"Marites Lumbay is a Harvest helper. Only a Farm owner or Farm technician signs in; ..." for a refused account.</summary>
    public static string CannotSignInMessage(string fullName, string position) =>
        $"{fullName} is {(string.IsNullOrWhiteSpace(position) ? "recorded without a position" : "a " + position.Trim())}. Only a Farm owner or Farm technician signs in; change their position on their page first.";
}
