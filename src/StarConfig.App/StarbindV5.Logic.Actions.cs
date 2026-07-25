using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using ShapeEllipse = System.Windows.Shapes.Ellipse;

namespace StarConfig;

public sealed partial class StarbindV5Window
{
    private void BuildActionBrowser()
    {
        _actionTree.Items.Clear();
        if (_profile is null) return;
        var term = _actionSearch.Text.Trim();
        var actions = CanonicalActions().Where(action => StarbindActionSearch.Matches(action, term)).ToList();

        if (actions.Count == 0)
        {
            _actionTree.Items.Add(new TreeViewItem
            {
                Header = $"No actions match “{term}”. Try a shorter name, game state, or common term such as gear or quantum.",
                Foreground = Muted,
                IsEnabled = false
            });
            return;
        }

        foreach (var context in ContextOrder.Where(context => actions.Any(action => action.Context.Equals(context, StringComparison.OrdinalIgnoreCase))))
        {
            var contextNode = TreeGroup(ContextGlyph(context) + "  " + context.ToUpperInvariant());
            foreach (var categoryGroup in actions.Where(action => action.Context.Equals(context, StringComparison.OrdinalIgnoreCase)).GroupBy(action => action.Category).OrderBy(group => group.Key))
            {
                var categoryNode = TreeGroup(categoryGroup.Key);
                foreach (var action in categoryGroup.OrderBy(action => action.DisplayName))
                {
                    var header = new DockPanel { LastChildFill = true };
                    var dragHandle = new TextBlock
                    {
                        Text = "⋮⋮",
                        Foreground = Cyan,
                        FontSize = 12,
                        Margin = new Thickness(0, 0, 6, 0),
                        Cursor = System.Windows.Input.Cursors.SizeAll,
                        ToolTip = "Drag this action onto a physical control"
                    };
                    DockPanel.SetDock(dragHandle, Dock.Left);
                    header.Children.Add(dragHandle);
                    var behavior = new Border
                    {
                        Background = BehaviorBrush(action.Behavior),
                        BorderBrush = Border,
                        BorderThickness = new Thickness(1),
                        CornerRadius = new CornerRadius(3),
                        Padding = new Thickness(5, 1, 5, 1),
                        Margin = new Thickness(7, 0, 0, 0),
                        Child = new TextBlock { Text = action.Behavior.ToUpperInvariant(), FontSize = 8, Foreground = Muted }
                    };
                    DockPanel.SetDock(behavior, Dock.Right);
                    header.Children.Add(behavior);
                    header.Children.Add(new TextBlock { Text = action.DisplayName, TextTrimming = TextTrimming.CharacterEllipsis });
                    categoryNode.Items.Add(new TreeViewItem
                    {
                        Header = header,
                        Tag = action,
                        Foreground = Text,
                        Padding = new Thickness(2),
                        Cursor = System.Windows.Input.Cursors.Hand,
                        ToolTip = $"Drag {action.DisplayName} onto a physical control, or double-click to assign it to the selected control."
                    });
                }
                categoryNode.IsExpanded = !string.IsNullOrWhiteSpace(term) || categoryGroup.Key == "Movement";
                contextNode.Items.Add(categoryNode);
            }
            contextNode.IsExpanded = !string.IsNullOrWhiteSpace(term) || context == "Flight";
            _actionTree.Items.Add(contextNode);
        }
    }

    private void BrowserActionChanged()
    {
        if (_actionTree.SelectedItem is not TreeViewItem item || item.Tag is not StarbindAction action) return;
        SelectAction(action);
        _suppressUi = true;
        _primaryActionPicker.SelectedItem = FindActionChoice(_primaryActionPicker, action);
        _suppressUi = false;
    }

    private void BrowserActionDoubleClicked(object sender, System.Windows.Input.MouseButtonEventArgs e)
    {
        if (_selectedControl is null)
        {
            SetStatus("Choose a physical control before assigning an action.");
            return;
        }
        if (_actionTree.SelectedItem is not TreeViewItem { Tag: StarbindAction action }) return;
        AssignPrimaryAction(action);
        e.Handled = true;
    }

    private void SelectAction(StarbindAction action)
    {
        _selectedAction = action;
        var explanation = ActionExplanation(action);
        _actionDescription.Text = explanation;
        _browserActionTitle.Text = $"{action.DisplayName} ({action.Context})";
        _browserActionBody.Text = $"{explanation}\n\nCategory: {action.Category}\nBehavior: {action.Behavior}\nIntent: {action.Intent}\n\nAdvanced details\nAction map: {action.ActionMap}\nRaw action: {action.ActionName}";
        _similarActions.Children.Clear();
        var peers = _profile is null ? [] : UniqueActions(_profile.Actions)
            .Where(candidate => candidate.Identity != action.Identity && !string.IsNullOrWhiteSpace(action.Intent) && candidate.Intent.Equals(action.Intent, StringComparison.OrdinalIgnoreCase))
            .OrderBy(candidate => candidate.Context)
            .ThenBy(candidate => candidate.Behavior)
            .Take(8)
            .ToList();
        if (peers.Count == 0)
        {
            _similarActions.Children.Add(new TextBlock { Text = "No known semantic peers. This action stays independent.", Foreground = Faint, TextWrapping = TextWrapping.Wrap });
        }
        else
        {
            foreach (var peer in peers)
            {
                var compatible = peer.Behavior.Equals(action.Behavior, StringComparison.OrdinalIgnoreCase);
                _similarActions.Children.Add(new TextBlock
                {
                    Text = $"{peer.Context}: {peer.DisplayName} [{peer.Behavior}]",
                    Foreground = compatible ? Muted : Amber,
                    TextWrapping = TextWrapping.Wrap,
                    Margin = new Thickness(0, 1, 0, 1),
                    ToolTip = compatible ? "Compatible behavior" : "Similar intent, different behavior. Starbind will not merge these automatically."
                });
            }
        }
        _compareButton.IsEnabled = peers.Count > 0;
    }

    private void BuildStateRows()
    {
        _stateRows.Children.Clear();
        _visibleStates.Clear();
        _statePickers.Clear();
        _stateChecks.Clear();
        if (_profile is null || _selectedControl is null)
        {
            _stateRows.Children.Add(new TextBlock { Text = "Select a profile and physical control.", Foreground = Muted });
            RefreshMappingAssistant();
            return;
        }

        var plan = GetOrCreatePlan(_selectedControl);
        foreach (var context in ContextOrder.Where(context => _profile.Actions.Any(action => action.Context.Equals(context, StringComparison.OrdinalIgnoreCase))))
        {
            var state = plan.States[context];
            _visibleStates[context] = state;
            var row = new Grid { Margin = new Thickness(0, 0, 0, 5) };
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(76) });
            row.ColumnDefinitions.Add(new ColumnDefinition());
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(24) });
            var check = new CheckBox { Content = context, Foreground = Text, VerticalAlignment = VerticalAlignment.Center, IsChecked = state.Enabled, Tag = state };
            check.Checked += StateCheckChanged;
            check.Unchecked += StateCheckChanged;
            _stateChecks[context] = check;
            row.Children.Add(check);
            var choices = CanonicalActions()
                .Select(action => new ActionChoice(action, $"{action.DisplayName} — {action.Context} [{CorrectedBehavior(action)}]"))
                .ToList();
            var picker = new ComboBox
            {
                ItemsSource = choices,
                SelectedItem = state.Action is null ? null : choices.FirstOrDefault(choice => SameAction(choice.Action, state.Action)),
                Tag = state,
                ToolTip = "Choose any action. Actions from another game state are assigned to their actual state automatically."
            };
            StyleCombo(picker);
            picker.SelectionChanged += StatePickerChanged;
            _statePickers[context] = picker;
            Grid.SetColumn(picker, 1);
            row.Children.Add(picker);
            var dot = new ShapeEllipse { Width = 9, Height = 9, Fill = StateBrush(state), VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center };
            dot.ToolTip = state.Status;
            Grid.SetColumn(dot, 2);
            row.Children.Add(dot);
            _stateRows.Children.Add(row);
        }

        var allActions = BuildCorrectedActionChoices(true);
        _suppressUi = true;
        _primaryActionPicker.ItemsSource = allActions;
        _primaryActionPicker.SelectedItem = _selectedAction is null ? null : allActions.FirstOrDefault(choice => SameAction(choice.Action, _selectedAction));
        _suppressUi = false;
        RefreshMappingAssistant();
    }

    private ControlBindingPlan GetOrCreatePlan(StarbindControl control)
    {
        if (_pendingPlans.TryGetValue(control.Input, out var existingPlan)) return existingPlan;
        var plan = new ControlBindingPlan { Input = control.Input, FriendlyName = control.DisplayName };
        if (_profile is null) return plan;
        var current = CurrentAssignments(control).ToList();
        foreach (var context in ContextOrder.Where(context => _profile.Actions.Any(action => action.Context.Equals(context, StringComparison.OrdinalIgnoreCase))))
        {
            var choices = CanonicalActions();
            var existing = current.Where(action => action.Context.Equals(context, StringComparison.OrdinalIgnoreCase)).ToList();
            var selected = existing.Count == 0 ? null : choices.FirstOrDefault(choice => SameAction(choice, existing[0]));
            var state = new PlannedStateBinding
            {
                Context = context,
                Choices = choices,
                Existing = existing,
                Enabled = existing.Count > 0,
                Action = selected
            };
            UpdateStateStatus(state);
            plan.States[context] = state;
        }
        _pendingPlans[control.Input] = plan;
        return plan;
    }

    private void StateCheckChanged(object sender, RoutedEventArgs e)
    {
        if (_suppressUi || sender is not CheckBox { Tag: PlannedStateBinding state } check) return;
        state.Enabled = check.IsChecked == true;
        if (state.Enabled && state.Action is null)
        {
            _suppressUi = true;
            check.IsChecked = false;
            _suppressUi = false;
            state.Enabled = false;
            SetStatus($"Choose an action for {state.Context} before enabling that state. Starbind will never pick an arbitrary action for you.");
            return;
        }
        UpdateStateStatus(state);
        MarkCurrentPlanDirty();
        BuildWarnings();
        BuildStateOverview();
        RefreshMappingAssistant();
    }

    private void StatePickerChanged(object sender, SelectionChangedEventArgs e)
    {
        if (_suppressUi || sender is not ComboBox { Tag: PlannedStateBinding state } picker) return;
        var selected = (picker.SelectedItem as ActionChoice)?.Action;
        if (selected is not null && !selected.Context.Equals(state.Context, StringComparison.OrdinalIgnoreCase))
        {
            var plan = _selectedControl is null ? null : GetOrCreatePlan(_selectedControl);
            if (plan is not null && plan.States.TryGetValue(selected.Context, out var actualState))
            {
                actualState.Action = selected;
                actualState.Enabled = true;
                UpdateStateStatus(actualState);
                plan.IsDirty = true;
                MarkDirty();
                SetStatus($"{selected.DisplayName} belongs to {selected.Context}; it was assigned there. Every mode chooser can browse the full catalog.");
                BuildStateRows();
                BuildWarnings();
                BuildStateOverview();
            }
            return;
        }
        state.Action = selected;
        state.Enabled = selected is not null;
        _suppressUi = true;
        if (_stateChecks.TryGetValue(state.Context, out var check)) check.IsChecked = state.Enabled;
        _suppressUi = false;
        UpdateStateStatus(state);
        if (state.Action is not null) SelectAction(state.Action);
        MarkCurrentPlanDirty();
        BuildWarnings();
        BuildStateOverview();
        RefreshMappingAssistant();
    }

    private void PrimaryActionChanged()
    {
        if (_suppressUi || _primaryActionPicker.SelectedItem is not ActionChoice choice || _selectedControl is null) return;
        AssignPrimaryAction(choice.Action);
    }

    private void AssignPrimaryAction(StarbindAction action)
    {
        if (_selectedControl is null) return;
        SelectAction(action);
        if (_visibleStates.TryGetValue(action.Context, out var primary))
        {
            primary.Action = action;
            primary.Enabled = true;
            UpdateStateStatus(primary);
            _suppressUi = true;
            if (_statePickers.TryGetValue(action.Context, out var picker)) picker.SelectedItem = FindActionChoice(picker, action);
            if (_stateChecks.TryGetValue(action.Context, out var check)) check.IsChecked = true;
            _suppressUi = false;
        }

        var plan = GetOrCreatePlan(_selectedControl);
        StarbindSuggestions.ApplyRelatedActions(plan, action, approve: false, includeExisting: false);
        _suppressUi = true;
        try
        {
            foreach (var state in _visibleStates.Values.Where(state => state.Status == "SUGGESTED" && state.Action is not null))
            {
                if (_statePickers.TryGetValue(state.Context, out var picker)) picker.SelectedItem = FindActionChoice(picker, state.Action!);
                if (_stateChecks.TryGetValue(state.Context, out var check)) check.IsChecked = false;
            }
        }
        finally { _suppressUi = false; }
        MarkCurrentPlanDirty();
        BuildWarnings();
        BuildStateOverview();
        RefreshMappingAssistant();
        SetStatus($"✓ {_selectedControl.DisplayName} → {action.DisplayName} ({action.Context}). Related actions remain suggestions until approved.", Green);
    }

    private void RefreshMappingAssistant()
    {
        _mappingAssistantStates.Children.Clear();
        if (_profile is null || _selectedControl is null)
        {
            _mappingAssistantHost.Visibility = Visibility.Collapsed;
            return;
        }
        var suggestions = _visibleStates.Values
            .Where(state => state.Action is not null && state.Status == "SUGGESTED")
            .OrderBy(state => ContextIndex(state.Context))
            .ToList();
        if (suggestions.Count == 0)
        {
            _mappingAssistantHost.Visibility = Visibility.Collapsed;
            _mappingAssistantChooser.Visibility = Visibility.Collapsed;
            return;
        }
        _mappingAssistantHost.Visibility = Visibility.Visible;
        _mappingAssistantBody.Text = $"{_selectedControl.DisplayName} can perform the same kind of job in other game states. These are not mapped unless you approve them.";
        foreach (var state in suggestions.Take(7))
        {
            _mappingAssistantStates.Children.Add(new TextBlock
            {
                Text = $"{ContextGlyph(state.Context)}  {state.Context}: {state.Action!.DisplayName}",
                Foreground = state.HasConflict ? Amber : Text,
                FontSize = 9.5,
                Margin = new Thickness(0, 1, 0, 1),
                TextTrimming = TextTrimming.CharacterEllipsis
            });
        }
    }

    private void MappingAssistantKeepAll(object sender, RoutedEventArgs e)
    {
        if (_selectedControl is null) return;
        var changed = false;
        _suppressUi = true;
        try
        {
            foreach (var state in _visibleStates.Values.Where(state => state.Action is not null))
            {
                if (!state.Enabled) changed = true;
                state.Enabled = true;
                UpdateStateStatus(state);
                if (_stateChecks.TryGetValue(state.Context, out var check)) check.IsChecked = true;
            }
        }
        finally { _suppressUi = false; }
        _mappingAssistantChooser.Visibility = Visibility.Collapsed;
        if (changed) MarkCurrentPlanDirty();
        BuildWarnings();
        BuildStateOverview();
        RefreshMappingAssistant();
        SetStatus("The suggested state assignments were added. Nothing is written until Save.");
    }

    private void MappingAssistantChoose(object sender, RoutedEventArgs e)
    {
        _mappingAssistantChecks.Clear();
        _mappingAssistantChooserRows.Children.Clear();
        foreach (var state in _visibleStates.Values.Where(state => state.Action is not null).OrderBy(state => ContextIndex(state.Context)))
        {
            var check = new CheckBox
            {
                Content = $"{state.Context} - {state.Action!.DisplayName}",
                IsChecked = state.Enabled,
                Foreground = Text,
                Margin = new Thickness(0, 2, 0, 2),
                ToolTip = state.Action.Description
            };
            _mappingAssistantChecks[state.Context] = check;
            _mappingAssistantChooserRows.Children.Add(check);
        }
        _mappingAssistantChooser.Visibility = Visibility.Visible;
    }

    private void MappingAssistantConfirm(object sender, RoutedEventArgs e)
    {
        if (_selectedControl is null) return;
        _suppressUi = true;
        try
        {
            foreach (var state in _visibleStates.Values.Where(state => state.Action is not null))
            {
                state.Enabled = _mappingAssistantChecks.TryGetValue(state.Context, out var check) && check.IsChecked == true;
                UpdateStateStatus(state);
                if (_stateChecks.TryGetValue(state.Context, out var stateCheck)) stateCheck.IsChecked = state.Enabled;
            }
        }
        finally { _suppressUi = false; }
        _mappingAssistantChooser.Visibility = Visibility.Collapsed;
        MarkCurrentPlanDirty();
        BuildWarnings();
        BuildStateOverview();
        RefreshMappingAssistant();
        SetStatus("State choices confirmed. Unchecked states will lose this physical input when the profile is saved.");
    }

    private void BuildStateOverview()
    {
        _stateOverview.Children.Clear();
        if (_selectedControl is null) return;
        foreach (var state in _visibleStates.Values.OrderBy(state => ContextIndex(state.Context)))
        {
            var card = new Border
            {
                Width = 116,
                Height = 92,
                Margin = new Thickness(0, 0, 5, 5),
                Padding = new Thickness(7),
                Background = Field,
                BorderBrush = state.Enabled ? Blue : Border,
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(4),
                ToolTip = $"{state.Context}\n{state.Action?.DisplayName ?? "Not assigned"}\nInput: {_selectedControl.Input}\nBehavior: {state.Action?.Behavior ?? "-"}"
            };
            var stack = new StackPanel();
            stack.Children.Add(new TextBlock { Text = ContextGlyph(state.Context) + "  " + state.Context.ToUpperInvariant(), FontWeight = FontWeights.Bold, Foreground = state.Enabled ? Cyan : Muted, FontSize = 9.5 });
            stack.Children.Add(new TextBlock { Text = state.Enabled ? state.Action?.DisplayName ?? "Missing action" : "Not assigned", TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 7, 0, 0), FontSize = 9.5, MaxHeight = 31 });
            stack.Children.Add(new TextBlock { Text = state.Status, Foreground = StateBrush(state), Margin = new Thickness(0, 5, 0, 0), FontSize = 8.5, FontWeight = FontWeights.Bold });
            card.Child = stack;
            _stateOverview.Children.Add(card);
        }
    }

    private void BuildWarnings()
    {
        var warnings = new List<StarbindWarning>();
        if (_profile is null) warnings.Add(new("!", "No profile loaded.", Amber));
        else if (_selectedControl is null) warnings.Add(new("i", "Select a physical control.", Cyan));
        else
        {
            var current = EffectiveAssignments(_selectedControl).ToList();
            foreach (var group in current.GroupBy(action => action.Context).Where(group => group.Count() > 1)) warnings.Add(new("!", $"{group.Key}: {_selectedControl.DisplayName} is assigned to {group.Count()} actions.", Amber));
            var intents = current.Select(action => action.Intent).Where(intent => !string.IsNullOrWhiteSpace(intent)).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            if (intents.Count > 1) warnings.Add(new("!", "This control performs unrelated intents across game states.", Amber));
            foreach (var state in _visibleStates.Values.Where(state => state.Enabled && state.Action is null)) warnings.Add(new("!", $"{state.Context} is enabled without an action.", Red));
            foreach (var state in _visibleStates.Values.Where(state => state.HasConflict)) warnings.Add(new("!", $"{state.Context}: this control already has {state.Existing.Count} bindings.", Amber));
            foreach (var conflict in FindConflictGroups().Take(4)) warnings.Add(new("!", $"{conflict.Context}: {FriendlyInputName(conflict.Input)} is bound to {conflict.Actions.Count} actions.", Amber));
            if (_pendingPlans.Values.Any(plan => plan.IsDirty) || _axisTunings.Count > 0) warnings.Add(new("•", "Unsaved changes are staged. Validate or save when ready.", Blue));
            if (warnings.Count == 0) warnings.Add(new("✓", "No critical conflicts for this control.", Green));
        }
        _warnings.ItemsSource = warnings;
        _warnings.ItemTemplate = WarningTemplate();
        _resolveAllButton.Visibility = FindConflictGroups().Count > 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    private string FriendlyInputName(string input)
    {
        if (_profile is null) return input;
        var instance = StarbindInput.DeviceInstance(input);
        var device = _profile.Devices.FirstOrDefault(item => item.Instance == instance && input.StartsWith(item.InputPrefix + "_", StringComparison.OrdinalIgnoreCase));
        if (device is null) return input;
        return _hardware.BuildControls(device, _profile, _settings).FirstOrDefault(control => control.Input.Equals(input, StringComparison.OrdinalIgnoreCase))?.DisplayName ?? input;
    }

    private IReadOnlyList<ConflictGroup> FindConflictGroups()
    {
        if (_profile is null) return [];
        return _profile.Actions.Where(action => action.IsBound)
            .GroupBy(action => $"{action.Context}|{action.Input}", StringComparer.OrdinalIgnoreCase)
            .Where(group => group.Count() > 1)
            .Select(group =>
            {
                var actions = group.ToList();
                var recommended = actions.OrderByDescending(action => KnownActionScore(action)).ThenBy(action => action.DisplayName).First();
                return new ConflictGroup(actions[0].Context, actions[0].Input, actions, recommended);
            })
            .OrderBy(group => ContextIndex(group.Context))
            .ThenBy(group => group.Input)
            .ToList();
    }

    private void MarkCurrentPlanDirty()
    {
        if (_selectedControl is null) return;
        var plan = GetOrCreatePlan(_selectedControl);
        plan.IsDirty = true;
        MarkDirty();
    }

    private void MarkDirty()
    {
        _savedText.Text = "Unsaved changes";
        _savedText.Foreground = Amber;
        _statusDot.Fill = Amber;
    }

    private static void UpdateStateStatus(PlannedStateBinding state)
    {
        state.Status = !state.Enabled ? "OFF"
            : state.HasConflict ? "CONFLICT"
            : state.Action is null ? "MISSING"
            : state.Existing.Any(existing => SameAction(existing, state.Action)) ? "BOUND"
            : state.Status == "SUGGESTED" ? "SUGGESTED"
            : "PENDING";
    }

    private static Brush StateBrush(PlannedStateBinding state) => state.Status switch
    {
        "BOUND" => Green,
        "SUGGESTED" => Green,
        "PENDING" => Blue,
        "CONFLICT" => Amber,
        "MISSING" => Red,
        _ => Faint
    };

    private static Brush BehaviorBrush(string behavior) => behavior switch
    {
        "Axis" => BlueDim,
        "Toggle" => Paint("#4A2C68"),
        "Cycle" => Paint("#5B4320"),
        "Hold" => Paint("#244C3A"),
        _ => Field
    };

    private static IReadOnlyList<StarbindAction> UniqueActions(IEnumerable<StarbindAction> actions)
        => actions.GroupBy(action => $"{action.ActionMap}|{action.ActionOrdinal}|{action.ActionName}").Select(group => group.First()).ToList();

    private static bool SameAction(StarbindAction left, StarbindAction right)
        => left.ActionOrdinal == right.ActionOrdinal
           && left.ActionMap.Equals(right.ActionMap, StringComparison.OrdinalIgnoreCase)
           && left.ActionName.Equals(right.ActionName, StringComparison.OrdinalIgnoreCase);

    private static ActionChoice? FindActionChoice(ComboBox picker, StarbindAction action)
        => (picker.ItemsSource as IEnumerable<ActionChoice>)?.FirstOrDefault(choice => SameAction(choice.Action, action));

    private static string ContextGlyph(string context) => context switch
    {
        "Flight" => "✈",
        "Vehicle" => "▣",
        "On Foot" => "♟",
        "EVA" => "◎",
        "Turret" => "⌖",
        "Mining" => "◆",
        "Salvage" => "◇",
        _ => "•"
    };

    private static int ContextIndex(string context) => Array.FindIndex(ContextOrder, item => item.Equals(context, StringComparison.OrdinalIgnoreCase)) is var index && index >= 0 ? index : 99;
    private static int KnownActionScore(StarbindAction action) => action.Description.Contains("Controls ", StringComparison.OrdinalIgnoreCase) ? 0 : 2;

    private static string ActionExplanation(StarbindAction action)
    {
        var distinction = action.Intent switch
        {
            "Operator Mode" => "Operator Mode changes the current task inside a master mode. It is not the same control as Master Mode.",
            "Master Mode" => "Master Mode changes the ship's broad operating mode. It is not interchangeable with Operator Mode.",
            _ => string.Empty
        };
        return string.IsNullOrWhiteSpace(distinction) ? action.Description : action.Description + "\n\n" + distinction;
    }
}
