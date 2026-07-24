namespace StarConfig;

public static class StarbindSuggestions
{
    public static int ApplyRelatedActions(
        ControlBindingPlan plan,
        StarbindAction primaryAction,
        bool approve,
        bool includeExisting)
    {
        if (string.IsNullOrWhiteSpace(primaryAction.Intent)) return 0;

        var changed = 0;
        foreach (var state in plan.States.Values)
        {
            if (state.Context.Equals(primaryAction.Context, StringComparison.OrdinalIgnoreCase)) continue;
            if (!includeExisting && (state.Existing.Count > 0 || state.Enabled)) continue;

            var peer = state.Choices.FirstOrDefault(candidate =>
                candidate.Intent.Equals(primaryAction.Intent, StringComparison.OrdinalIgnoreCase)
                && candidate.Behavior.Equals(primaryAction.Behavior, StringComparison.OrdinalIgnoreCase));
            if (peer is null) continue;

            state.Action = peer;
            state.Enabled = approve;
            state.Status = approve ? "PENDING" : "SUGGESTED";
            changed++;
        }

        return changed;
    }
}
