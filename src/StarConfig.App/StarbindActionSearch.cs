namespace StarConfig;

public static class StarbindActionSearch
{
    private static readonly Dictionary<string, string[]> Aliases = new(StringComparer.OrdinalIgnoreCase)
    {
        ["gear"] = ["landing gear"],
        ["lg"] = ["landing gear"],
        ["quantum"] = ["quantum drive", "qt"],
        ["qt"] = ["quantum drive"],
        ["scm"] = ["master mode", "standard control mode"],
        ["nav"] = ["navigation", "nav mode"],
        ["weapons"] = ["weapon", "fire"],
        ["lights"] = ["light", "headlight"],
        ["brake"] = ["spacebrake", "space brake"],
        ["strafe"] = ["thrust", "translation"]
    };

    public static bool Matches(StarbindAction action, string? query)
    {
        if (string.IsNullOrWhiteSpace(query)) return true;
        var haystack = string.Join(' ', action.DisplayName, action.ActionName, action.ActionMap, action.Context,
            action.Category, action.Intent, action.Behavior, action.Description).ToLowerInvariant();
        return Tokens(query).All(token => haystack.Contains(token, StringComparison.OrdinalIgnoreCase)
            || (Aliases.TryGetValue(token, out var aliases) && aliases.Any(alias => haystack.Contains(alias, StringComparison.OrdinalIgnoreCase))));
    }

    private static IEnumerable<string> Tokens(string query) => query
        .Split([' ', '\t', '-', '_', '/'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Select(token => token.ToLowerInvariant())
        .Distinct(StringComparer.OrdinalIgnoreCase);
}
