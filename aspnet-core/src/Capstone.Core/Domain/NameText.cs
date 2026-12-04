using System.Text.RegularExpressions;

namespace Capstone.Domain;

/// <summary>
/// Names the farm types into its setup lists (DEC-207): spaces at the ends removed and runs of spaces inside made one, so
/// "Agricultural  lime" and "Agricultural lime" are the same name. Letter case is compared by the database (not case-sensitive).
/// </summary>
public static class NameText
{
    private static readonly Regex Spaces = new(@"\s+", RegexOptions.Compiled);

    public static string Tidy(string value) => Spaces.Replace(value ?? string.Empty, " ").Trim();

    /// <summary>The message when a new name matches one already in the list, or one removed from it.</summary>
    public static string Taken(string what, string name, bool removed) => removed
        ? $"{what} '{name}' was removed earlier. Restore it from the Removed list instead of adding it again."
        : $"{what} '{name}' already exists.";
}
