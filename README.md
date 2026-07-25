# Starbind

Starbind is a native Windows control-profile editor for Star Citizen. It is built around the controls on your desk—not raw XML action names.

## The simple workflow

1. Open a Star Citizen keybind XML file. Its filename does not matter.
2. Choose a connected keyboard, mouse, gamepad, stick, throttle, or pedal set.
3. Click a control or use **Listen for Input** and press it physically.
4. Search for an action, then double-click or drag it onto the control.
5. Review optional related actions for other game states.
6. Save safely, then open the RSI Launcher.

Related actions are suggestions only. Starbind never silently enables another binding, and it keeps distinct behaviors such as Axis, Toggle, Cycle, Hold, and Direct separate.

## What it does

- Recognizes Star Citizen keybind XML by its action-map contents, regardless of filename.
- Reads exact keyboard, gamepad, joystick, throttle, and pedal product names from the profile.
- Selects or listens for a physical key, button, hat, or axis.
- Keeps connected physical devices visible and hides disconnected devices from the main device strip.
- Shows every action assigned to that control across Flight, Vehicle, On Foot, EVA, Turret, Mining, Salvage, and General contexts.
- Suggests equivalent actions across states while keeping Axis, Toggle, Cycle, Hold, and Direct behaviors distinct.
- Supports quick assignment, searchable double-click assignment, and drag-and-drop onto viewer controls.
- Preserves multiple rebinds and attributes such as `multiTap`.
- Detects duplicate or unrelated assignments.
- Reads and writes device deadzones.
- Creates a timestamped backup and validates the XML before replacing the profile.
- Installs as a self-contained Windows application with no separate .NET runtime required.

## Distribution

Public users download `Starbind-Setup.exe` from GitHub Releases. The source tree and build files are not required after installation.

## Safety

Starbind edits recognized Star Citizen keybind XML. Every write creates a copy in a `Starbind Backups` folder beside the profile before the original file is replaced.

Unsaved work is protected when switching profiles or closing the application. The replacement XML is parsed successfully before it replaces the original profile.
