using System.Windows;
using System.Windows.Controls;
using System.Windows.Threading;

namespace StarConfig;

public sealed partial class StarbindV5Window
{
    private void ApplyReferencePolish()
    {
        Dispatcher.BeginInvoke(() =>
        {
            InstallV8Corrections();
            ApplyToolRowSpacing();
            SelectMostAssignedControl();
            BringSelectedDeviceCardIntoView();
        }, DispatcherPriority.Loaded);
    }

    private void ApplyToolRowSpacing()
    {
        _view3DButton.Visibility = Visibility.Collapsed;
        _testButton.FontSize = 9;
        _testButton.Padding = new Thickness(10, 6, 10, 6);
        _showUnassigned.Content = "Show Unassigned Only";
        _showUnassigned.FontSize = 8.5;
        _showUnassigned.Margin = new Thickness(7, 0, 14, 0);
        _zoomPicker.Width = 72;

        ScrollViewer.SetHorizontalScrollBarVisibility(_controlTree, ScrollBarVisibility.Disabled);
        ScrollViewer.SetVerticalScrollBarVisibility(_controlTree, ScrollBarVisibility.Auto);
        ScrollViewer.SetHorizontalScrollBarVisibility(_actionTree, ScrollBarVisibility.Disabled);
        ScrollViewer.SetVerticalScrollBarVisibility(_actionTree, ScrollBarVisibility.Auto);
        ScrollViewer.SetHorizontalScrollBarVisibility(_warnings, ScrollBarVisibility.Disabled);
        ScrollViewer.SetVerticalScrollBarVisibility(_warnings, ScrollBarVisibility.Auto);
    }

    private void SelectMostAssignedControl()
    {
        if (_selectedDevice is null || _profile is null) return;
        var best = _hardware.BuildControls(_selectedDevice, _profile, _settings)
            .Select(control => new
            {
                Control = control,
                Assignments = CurrentAssignments(control).ToList()
            })
            .Where(candidate => candidate.Assignments.Count > 0)
            .OrderByDescending(candidate => candidate.Assignments.Select(action => action.Context).Distinct(StringComparer.OrdinalIgnoreCase).Count())
            .ThenByDescending(candidate => candidate.Assignments.Count)
            .ThenByDescending(candidate => candidate.Control.IsAxis)
            .ThenBy(candidate => candidate.Control.DisplayName)
            .FirstOrDefault();
        if (best is null || best.Control.Input.Equals(_selectedControl?.Input, StringComparison.OrdinalIgnoreCase)) return;
        SelectControl(best.Control);
    }
}
