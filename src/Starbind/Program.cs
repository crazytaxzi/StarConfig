using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Text.Json;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace Starbind;

public static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        using var only = new Mutex(true, "Starbind.OneWindow", out bool first);
        if (!first) return 0;
        var app = new Application();
        app.DispatcherUnhandledException += (_, e) =>
        {
            Log(e.Exception);
            MessageBox.Show($"Something went wrong, and Starbind has to close. Your keybind file is safe.\n\n{e.Exception.Message}", "Starbind");
            e.Handled = true;
            app.Shutdown(1);
        };
        // --check picture.png opens the window, waits for the screens to say they are ready, saves what they look like, and closes. The build uses it.
        return app.Run(new MainWindow(args is ["--check", var picture] ? picture : null));
    }

    public static string Folder { get; } = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Starbind");

    public static void Log(object what)
    {
        try { Directory.CreateDirectory(Folder); File.AppendAllText(Path.Combine(Folder, "log.txt"), $"{DateTime.Now:s} {what}\n"); } catch (IOException) { }
    }
}

/// <summary>The window. It shows the screens in ui/ and does the work they ask for.</summary>
public sealed class MainWindow : Window
{
    private const string Site = "https://starbind.app/";
    private const string WebViewDownload = "https://go.microsoft.com/fwlink/p/?LinkId=2124703";
    private readonly WebView2 _view = new() { DefaultBackgroundColor = System.Drawing.Color.FromArgb(0x23, 0x40, 0xdc) };
    private readonly string? _check;
    private Controllers? _controllers;
    private List<GameInstall> _games = [];
    private GameInstall? _game;

    public MainWindow(string? check)
    {
        _check = check;
        Title = "Starbind";
        Width = 1440; Height = 880; MinWidth = 960; MinHeight = 620;
        WindowStartupLocation = WindowStartupLocation.CenterScreen;
        Background = new SolidColorBrush(Color.FromRgb(0x23, 0x40, 0xdc));
        Content = _view;
        Loaded += async (_, _) => await Start();
        Closed += (_, _) => _controllers?.Dispose();
    }

    private async Task Start()
    {
        try
        {
            var web = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Folder, "Window"));
            await _view.EnsureCoreWebView2Async(web);
        }
        catch (WebView2RuntimeNotFoundException)
        {
            if (MessageBox.Show("Starbind needs Microsoft's WebView2, which Windows 11 already has and Windows 10 sometimes doesn't.\n\nOpen Microsoft's download page?", "Starbind", MessageBoxButton.YesNo) == MessageBoxResult.Yes) OpenLink(WebViewDownload);
            Application.Current.Shutdown(2);
            return;
        }
        var core = _view.CoreWebView2;
        core.Settings.AreDefaultContextMenusEnabled = false;
        core.Settings.AreBrowserAcceleratorKeysEnabled = false;
        core.Settings.IsStatusBarEnabled = false;
        core.Settings.IsZoomControlEnabled = false;
        core.Settings.AreDevToolsEnabled = Debugger.IsAttached;
        core.AddWebResourceRequestedFilter(Site + "*", CoreWebView2WebResourceContext.All);
        core.WebResourceRequested += Serve;
        core.WebMessageReceived += Heard;
        core.NewWindowRequested += (_, e) => e.Handled = true;
        core.NavigationStarting += (_, e) => e.Cancel = !e.Uri.StartsWith(Site, StringComparison.Ordinal);
        try
        {
            _controllers = new Controllers(new WindowInteropHelper(this).Handle);
            _controllers.Moved += (id, control, value) => Tell("input", new { id, control, value });
            _controllers.Changed += () => Tell("devices", _controllers.All);
        }
        catch (Exception e) { Program.Log(e); }
        if (_check is not null) _ = Task.Delay(TimeSpan.FromSeconds(60)).ContinueWith(_ => Environment.Exit(3));
        core.Navigate(Site + "index.html");
    }

    private void Serve(object? sender, CoreWebView2WebResourceRequestedEventArgs e)
    {
        var name = "ui" + new Uri(e.Request.Uri).AbsolutePath;
        var file = Assembly.GetExecutingAssembly().GetManifestResourceStream(name);
        var type = Path.GetExtension(name) switch { ".html" => "text/html; charset=utf-8", ".css" => "text/css; charset=utf-8", ".js" => "text/javascript; charset=utf-8", ".webp" => "image/webp", ".ttf" => "font/ttf", _ => "application/octet-stream" };
        e.Response = _view.CoreWebView2.Environment.CreateWebResourceResponse(file, file is null ? 404 : 200, file is null ? "Not found" : "OK", $"Content-Type: {type}");
    }

    private void Tell(string what, object data) => Dispatcher.BeginInvoke(() =>
    {
        if (_view.CoreWebView2 is { } core) core.PostWebMessageAsJson(JsonSerializer.Serialize(new { ev = what, data }));
    });

    private async void Heard(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!e.Source.StartsWith(Site, StringComparison.Ordinal)) return;
        using var message = JsonDocument.Parse(e.WebMessageAsJson);
        var id = message.RootElement.GetProperty("id").GetInt32();
        var ask = message.RootElement.GetProperty("ask").GetString();
        var with = message.RootElement.TryGetProperty("with", out var w) ? w.Clone() : default;
        object reply;
        try { reply = new { id, ok = await Answer(ask, with) }; }
        catch (Exception x) { Program.Log(x); reply = new { id, error = x is UnauthorizedAccessException ? "Windows wouldn't let Starbind write to the game's folder." : x.Message }; }
        if (_view.CoreWebView2 is { } core) core.PostWebMessageAsJson(JsonSerializer.Serialize(reply));
    }

    private async Task<object?> Answer(string? ask, JsonElement with)
    {
        switch (ask)
        {
            case "start": return await Task.Run(() => Describe(null));
            case "game": var folder = with.GetString(); return await Task.Run(() => Describe(folder));
            case "find":
                var pick = new Microsoft.Win32.OpenFolderDialog { Title = "Find the folder Star Citizen is in, such as StarCitizen or LIVE" };
                if (pick.ShowDialog(this) != true) return null;
                var games = await Task.Run(() => GameInstall.Find([pick.FolderName, Path.Combine(pick.FolderName, "StarCitizen"), Path.Combine(pick.FolderName, "Roberts Space Industries", "StarCitizen")]).Where(g => g.Folder.StartsWith(pick.FolderName, StringComparison.OrdinalIgnoreCase)).ToList());
                if (games.Count == 0) throw new DirectoryNotFoundException("Star Citizen isn't in that folder.");
                var settings = ReadSettings();
                settings["gameFolder"] = JsonSerializer.SerializeToElement(pick.FolderName);
                WriteSettings(settings);
                return await Task.Run(() => Describe(games[0].Folder));
            case "save":
                var changes = with.Deserialize<Changes>() ?? throw new InvalidDataException("There was nothing to save.");
                return await Task.Run(() => { var path = Writable(); return new { backup = BindFile.Save(path, changes), now = Binds(path) }; });
            case "backups": return _game is null ? [] : BindFile.Backups(_game.BindFile).Take(30).Select(x => new { path = x, when = File.GetLastWriteTime(x).ToString("g") }).ToList();
            case "restore": var old = with.GetString()!; return await Task.Run(() => { var path = Writable(); BindFile.Restore(path, old); return Binds(path); });
            case "settings": WriteSettings(with.Deserialize<Dictionary<string, JsonElement>>()!); return true;
            case "ready":
                if (with.ValueKind == JsonValueKind.String) Program.Log(with.GetString()!);
                if (_check is not null)
                {
                    await Task.Delay(1500);
                    await using (var picture = File.Create(_check)) await _view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, picture);
                    Application.Current.Shutdown(with.ValueKind == JsonValueKind.True ? 0 : 4);
                }
                return true;
            default: throw new InvalidOperationException($"Unknown request: {ask}");
        }
    }

    /// <summary>The game rewrites this file when it closes, so saving while it runs would be undone.</summary>
    private string Writable()
    {
        if (_game is null) throw new FileNotFoundException("Starbind hasn't found Star Citizen yet.");
        if (GameInstall.IsRunning()) throw new InvalidOperationException("Close Star Citizen first. It writes over your controls when it closes.");
        if (!File.Exists(_game.BindFile)) throw new FileNotFoundException("Star Citizen hasn't made its controls file yet. Start the game once, get to the main menu, close it, then save here.");
        return _game.BindFile;
    }

    private static object Binds(string path)
    {
        var (binds, sticks) = BindFile.Load(path);
        return new { binds, sticks };
    }

    /// <summary>Everything the screens need to know: the game, its actions, what is bound now, and what is plugged in.</summary>
    private object Describe(string? folder)
    {
        var settings = ReadSettings();
        if (folder is null || _games.Count == 0)
        {
            var extra = settings.TryGetValue("gameFolder", out var g) && g.GetString() is { } kept ? new[] { kept, Path.Combine(kept, "StarCitizen"), Path.Combine(kept, "Roberts Space Industries", "StarCitizen") } : [];
            _games = GameInstall.Find(extra);
        }
        if (folder is not null && _games.All(x => !x.Folder.Equals(folder, StringComparison.OrdinalIgnoreCase)) && GameInstall.Open(folder) is { } chosen) _games.Insert(0, chosen);
        _game = _games.FirstOrDefault(x => x.Folder.Equals(folder, StringComparison.OrdinalIgnoreCase)) ?? _games.FirstOrDefault();

        object? actions = null, now = null;
        string? trouble = null;
        if (_game is not null)
        {
            try { actions = _game.Actions(Program.Folder); }
            catch (Exception e) { Program.Log(e); trouble = $"Starbind couldn't read this version of the game: {e.Message}"; }
            try { if (File.Exists(_game.BindFile)) now = Binds(_game.BindFile); }
            catch (Exception e) { Program.Log(e); trouble = $"Your controls file couldn't be read: {e.Message}"; }
        }
        return new
        {
            version = Assembly.GetExecutingAssembly().GetName().Version?.ToString(3),
            game = _game is null ? null : new { folder = _game.Folder, channel = _game.Channel, version = _game.Version },
            games = _games.Select(x => new { folder = x.Folder, channel = x.Channel, version = x.Version }),
            actions, now, trouble, settings,
            devices = _controllers?.All ?? [],
        };
    }

    private static string SettingsFile => Path.Combine(Program.Folder, "settings.json");

    private static Dictionary<string, JsonElement> ReadSettings()
    {
        try { return JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(File.ReadAllText(SettingsFile)) ?? []; }
        catch (Exception e) when (e is IOException or JsonException) { return []; }
    }

    private static void WriteSettings(Dictionary<string, JsonElement> settings)
    {
        Directory.CreateDirectory(Program.Folder);
        File.WriteAllText(SettingsFile + ".new", JsonSerializer.Serialize(settings));
        File.Move(SettingsFile + ".new", SettingsFile, true);
    }

    private static void OpenLink(string url) => Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
}
