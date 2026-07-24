using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;

namespace StarConfig;

public sealed partial class StarbindV5Window
{
    private readonly HashSet<string> _assistantAcknowledgedInputs = new(StringComparer.OrdinalIgnoreCase);
    private Point _actionDragStart;
    private StarbindAction? _draggedAction;
    private bool _v8CorrectionsInstalled;

    private void InstallV8Corrections()
    {
        if (_v8CorrectionsInstalled) return;
        _v8CorrectionsInstalled = true;

        Title = "Starbind - Star Citizen Control Mapper";

        _testButton.ToolTip = "Open a real-time tester for the selected keyboard, mouse, joystick, throttle, pedals or gamepad.";

        _actionTree.PreviewMouseLeftButtonDown += BeginActionDrag;
        _actionTree.PreviewMouseMove += ContinueActionDrag;
        _deviceCanvasHost.AllowDrop = true;
        _deviceCanvasHost.PreviewDragOver += MappingTargetDragOver;
        _deviceCanvasHost.Drop += MappingTargetDrop;
        _controlTree.AllowDrop = true;
        _controlTree.PreviewDragOver += MappingTargetDragOver;
        _controlTree.Drop += MappingTargetDrop;

        _primaryActionPicker.DropDownOpened += (_, _) => RefreshPrimaryActionChoices();
        _primaryActionPicker.SelectionChanged += (_, _) =>
        {
            if (_suppressUi || _selectedControl is null) return;
            _assistantAcknowledgedInputs.Remove(_selectedControl.Input);
        };
        _mappingAssistantConfirm.Click += (_, _) => AcknowledgeAndDismissMappingAssistant();
        _mappingAssistantHost.IsVisibleChanged += (_, _) =>
        {
            if (_mappingAssistantHost.Visibility == Visibility.Visible
                && _selectedControl is not null
                && _assistantAcknowledgedInputs.Contains(_selectedControl.Input))
            {
                Dispatcher.BeginInvoke(() => _mappingAssistantHost.Visibility = Visibility.Collapsed, DispatcherPriority.Background);
            }
        };
    }

    private static string CorrectedBehavior(StarbindAction action)
    {
        var text = $"{action.ActionName} {action.DisplayName}".ToLowerInvariant();
        if (text.Contains("toggle", StringComparison.Ordinal)) return "Toggle";
        if (text.Contains("cycle", StringComparison.Ordinal)
            || text.Contains("next", StringComparison.Ordinal)
            || text.Contains("previous", StringComparison.Ordinal)
            || text.Contains("prev", StringComparison.Ordinal)) return "Cycle";
        if (text.Contains("hold", StringComparison.Ordinal)
            || text.Contains("push_to_talk", StringComparison.Ordinal)
            || text.Contains("pushtotalk", StringComparison.Ordinal)) return "Hold";
        if (action.Behavior.Equals("Axis", StringComparison.OrdinalIgnoreCase)
            || text.Contains("axis", StringComparison.Ordinal)
            || text.Contains("_abs", StringComparison.Ordinal)
            || text.Contains("strafe", StringComparison.Ordinal)
            || text.Contains("throttle", StringComparison.Ordinal)
            || text.Contains("pitch", StringComparison.Ordinal)
            || text.Contains("yaw", StringComparison.Ordinal)
            || text.Contains("roll", StringComparison.Ordinal)
            || text.Contains("elevation", StringComparison.Ordinal)
            || text.Contains("azimuth", StringComparison.Ordinal)) return "Axis";
        return action.Behavior;
    }

    private IReadOnlyList<StarbindAction> CanonicalActions()
    {
        if (_profile is null) return [];
        return _profile.Actions
            .GroupBy(action => $"{action.Context}|{action.ActionName}|{CorrectedBehavior(action)}", StringComparer.OrdinalIgnoreCase)
            .Select(group => group
                .OrderByDescending(action => action.IsBound)
                .ThenBy(action => action.ActionMap)
                .First())
            .OrderBy(action => ContextIndex(action.Context))
            .ThenBy(action => action.Category)
            .ThenBy(action => action.DisplayName)
            .ToList();
    }

    private IReadOnlyList<ActionChoice> BuildCorrectedActionChoices(bool includeContext)
    {
        var actions = CanonicalActions();
        var collisions = actions
            .GroupBy(action => $"{action.DisplayName}|{action.Context}|{CorrectedBehavior(action)}", StringComparer.OrdinalIgnoreCase)
            .ToDictionary(group => group.Key, group => group.Count(), StringComparer.OrdinalIgnoreCase);

        return actions.Select(action =>
        {
            var behavior = CorrectedBehavior(action);
            var key = $"{action.DisplayName}|{action.Context}|{behavior}";
            var label = includeContext
                ? $"{action.DisplayName} ({action.Context}) [{behavior}]"
                : $"{action.DisplayName} [{behavior}]";
            if (collisions[key] > 1) label += $" - {StarbindText.Humanize(action.ActionMap)}";
            return new ActionChoice(action, label);
        }).ToList();
    }

    private void RefreshPrimaryActionChoices()
    {
        if (_profile is null) return;
        var selected = _selectedAction;
        var choices = BuildCorrectedActionChoices(true);
        _suppressUi = true;
        try
        {
            _primaryActionPicker.ItemsSource = choices;
            _primaryActionPicker.SelectedItem = selected is null
                ? null
                : choices.FirstOrDefault(choice => SameAction(choice.Action, selected));
        }
        finally
        {
            _suppressUi = false;
        }
    }

    private void BeginActionDrag(object sender, MouseButtonEventArgs e)
    {
        _actionDragStart = e.GetPosition(_actionTree);
        _draggedAction = FindTaggedAncestor<StarbindAction>(e.OriginalSource as DependencyObject);
    }

    private void ContinueActionDrag(object sender, MouseEventArgs e)
    {
        if (e.LeftButton != MouseButtonState.Pressed || _draggedAction is null) return;
        var current = e.GetPosition(_actionTree);
        if (Math.Abs(current.X - _actionDragStart.X) < SystemParameters.MinimumHorizontalDragDistance
            && Math.Abs(current.Y - _actionDragStart.Y) < SystemParameters.MinimumVerticalDragDistance) return;

        var action = _draggedAction;
        _draggedAction = null;
        DragDrop.DoDragDrop(_actionTree, new DataObject(typeof(StarbindAction), action), DragDropEffects.Copy);
    }

    private void MappingTargetDragOver(object sender, DragEventArgs e)
    {
        e.Effects = e.Data.GetDataPresent(typeof(StarbindAction)) ? DragDropEffects.Copy : DragDropEffects.None;
        e.Handled = true;
    }

    private void MappingTargetDrop(object sender, DragEventArgs e)
    {
        if (e.Data.GetData(typeof(StarbindAction)) is not StarbindAction action) return;
        var control = FindTaggedAncestor<StarbindControl>(e.OriginalSource as DependencyObject) ?? _selectedControl;
        if (control is null)
        {
            SetStatus("Choose a physical control, then drag the action onto it.");
            return;
        }

        SelectControl(control);
        _assistantAcknowledgedInputs.Remove(control.Input);
        var plan = GetOrCreatePlan(control);
        if (!plan.States.TryGetValue(action.Context, out var state))
        {
            state = new PlannedStateBinding
            {
                Context = action.Context,
                Choices = CanonicalActions(),
                Existing = CurrentAssignments(control).Where(item => item.Context.Equals(action.Context, StringComparison.OrdinalIgnoreCase)).ToList(),
                Enabled = false,
                Action = null
            };
            plan.States[action.Context] = state;
        }
        state.Action = action;
        state.Enabled = true;
        UpdateStateStatus(state);
        plan.IsDirty = true;
        MarkDirty();
        BuildStateRows();
        BuildWarnings();
        BuildStateOverview();
        BuildDeviceVisual();
        SetStatus($"Assigned {action.DisplayName} to {control.DisplayName} in {action.Context}. Dragging maps only the action you chose; it does not add automatic companion binds.");
        e.Handled = true;
    }

    private static T? FindTaggedAncestor<T>(DependencyObject? source) where T : class
    {
        var current = source;
        while (current is not null)
        {
            if (current is FrameworkElement { Tag: T tagged }) return tagged;
            current = current is Visual or System.Windows.Media.Media3D.Visual3D
                ? VisualTreeHelper.GetParent(current)
                : LogicalTreeHelper.GetParent(current);
        }
        return null;
    }

    private void AcknowledgeAndDismissMappingAssistant()
    {
        if (_selectedControl is not null) _assistantAcknowledgedInputs.Add(_selectedControl.Input);
        _mappingAssistantChooser.Visibility = Visibility.Collapsed;
        _mappingAssistantHost.Visibility = Visibility.Collapsed;
    }

    private static IEnumerable<T> VisualDescendants<T>(DependencyObject root) where T : DependencyObject
    {
        for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
        {
            var child = VisualTreeHelper.GetChild(root, index);
            if (child is T match) yield return match;
            foreach (var descendant in VisualDescendants<T>(child)) yield return descendant;
        }
    }
}
