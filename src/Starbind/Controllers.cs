using System.Text.Json.Serialization;
using Vortice.DirectInput;

namespace Starbind;

/// <summary>A stick, throttle, pedal set, button box or gamepad that Windows can see right now.</summary>
public sealed record Controller(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("product")] string Product,
    [property: JsonPropertyName("vid")] string Vendor,
    [property: JsonPropertyName("pid")] string Model,
    [property: JsonPropertyName("pad")] bool Gamepad,
    [property: JsonPropertyName("axes")] int Axes,
    [property: JsonPropertyName("buttons")] int Buttons,
    [property: JsonPropertyName("hats")] int Hats);

/// <summary>
/// Reads controllers through DirectInput, which is also how the game names and numbers them.
/// Reports presses as the game's own words: button12, hat1_up, x, rotz, slider1.
/// </summary>
public sealed class Controllers : IDisposable
{
    private sealed class Live(Controller info, IDirectInputDevice8 device)
    {
        public Controller Info => info;
        public IDirectInputDevice8 Device => device;
        public HashSet<string> Down = [];
        public Dictionary<string, int>? Rest;
        public Dictionary<string, int> Sent = [];
    }

    private readonly IDirectInput8 _input = DInput.DirectInput8Create();
    private readonly nint _window;
    private readonly Lock _gate = new();
    private readonly CancellationTokenSource _stop = new();
    private List<Live> _live = [];

    /// <summary>Controller id, the control's name, and for a movement how far it went from -1 to 1. Buttons send 1, then 0.</summary>
    public event Action<string, string, double>? Moved;
    public event Action? Changed;

    public Controllers(nint window)
    {
        _window = window;
        Refresh();
        new Thread(Watch) { IsBackground = true, Name = "Controllers" }.Start();
    }

    public List<Controller> All { get { lock (_gate) return [.. _live.Select(x => x.Info)]; } }

    /// <summary>Looks again for plugged-in gear. True when something came or went.</summary>
    public bool Refresh()
    {
        var seen = _input.GetDevices(DeviceClass.GameControl, DeviceEnumerationFlags.AttachedOnly);
        lock (_gate)
        {
            if (seen.Select(x => x.InstanceGuid.ToString()).Order().SequenceEqual(_live.Select(x => x.Info.Id).Order())) return false;
            var next = new List<Live>();
            foreach (var found in seen)
            {
                if (_live.FirstOrDefault(x => x.Info.Id == found.InstanceGuid.ToString()) is { } known) { next.Add(known); continue; }
                try { next.Add(Open(found)); }
                catch (Exception e) when (e is SharpGen.Runtime.SharpGenException) { }
            }
            foreach (var gone in _live.Except(next)) gone.Device.Dispose();
            _live = next;
        }
        return true;
    }

    private Live Open(DeviceInstance found)
    {
        var device = _input.CreateDevice(found.InstanceGuid);
        device.SetCooperativeLevel(_window, CooperativeLevel.Background | CooperativeLevel.NonExclusive);
        device.SetDataFormat<RawJoystickState>();
        var guid = found.ProductGuid.ToString().ToUpperInvariant();
        var path = "";
        try { path = device.Properties.InterfacePath; } catch (SharpGen.Runtime.SharpGenException) { }
        var can = device.Capabilities;
        // Product GUIDs start with the model number, then the maker's: 0200231D is 231D:0200.
        var info = new Controller(found.InstanceGuid.ToString(), found.ProductName.Trim('\0', ' '), $"{found.ProductName.TrimEnd('\0')}  {{{guid}}}",
            guid[4..8].ToLowerInvariant(), guid[..4].ToLowerInvariant(), path.Contains("ig_", StringComparison.OrdinalIgnoreCase), can.AxeCount, can.ButtonCount, can.PovCount);
        return new Live(info, device);
    }

    private void Watch()
    {
        long look = Environment.TickCount64;
        while (!_stop.IsCancellationRequested)
        {
            Thread.Sleep(12);
            if (Environment.TickCount64 - look > 2500)
            {
                look = Environment.TickCount64;
                try { if (Refresh()) Changed?.Invoke(); } catch (SharpGen.Runtime.SharpGenException) { }
            }
            List<Live> now;
            lock (_gate) now = [.. _live];
            foreach (var one in now)
            {
                try
                {
                    if (one.Device.Acquire().Failure || one.Device.Poll().Failure) continue;
                    Read(one, one.Device.GetCurrentJoystickState());
                }
                catch (Exception e) when (e is SharpGen.Runtime.SharpGenException or ObjectDisposedException or NullReferenceException) { }
            }
        }
    }

    private void Read(Live one, JoystickState s)
    {
        var down = new HashSet<string>();
        for (int i = 0; i < s.Buttons.Length; i++) if (s.Buttons[i]) down.Add($"button{i + 1}");
        for (int i = 0; i < Math.Min(s.PointOfViewControllers.Length, one.Info.Hats); i++)
        {
            int at = s.PointOfViewControllers[i];
            if (at < 0 || at > 36000) continue;
            down.Add($"hat{i + 1}_" + (at < 4500 || at >= 31500 ? "up" : at < 13500 ? "right" : at < 22500 ? "down" : "left"));
        }
        var axes = new Dictionary<string, int> { ["x"] = s.X, ["y"] = s.Y, ["z"] = s.Z, ["rotx"] = s.RotationX, ["roty"] = s.RotationY, ["rotz"] = s.RotationZ };
        for (int i = 0; i < s.Sliders.Length; i++) axes[$"slider{i + 1}"] = s.Sliders[i];

        // Where everything sits when first seen is the starting point, so switches left on don't count as presses.
        if (one.Rest is null) { one.Rest = axes; one.Down = down; return; }
        foreach (var c in down.Except(one.Down)) Moved?.Invoke(one.Info.Id, c, 1);
        foreach (var c in one.Down.Except(down)) Moved?.Invoke(one.Info.Id, c, 0);
        one.Down = down;
        foreach (var (name, value) in axes)
        {
            if (Math.Abs(value - one.Sent.GetValueOrDefault(name, one.Rest[name])) < 1600) continue;
            one.Sent[name] = value;
            Moved?.Invoke(one.Info.Id, name, value / 32767.5 - 1);
        }
    }

    public void Dispose()
    {
        _stop.Cancel();
        lock (_gate) { foreach (var x in _live) x.Device.Dispose(); _live = []; }
        _input.Dispose();
    }
}
