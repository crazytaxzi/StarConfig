using System.Diagnostics;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Xml.Linq;

namespace Starbind;

/// <summary>One thing the game lets you bind, with the buttons it uses out of the box.</summary>
public sealed record GameAction(
    [property: JsonPropertyName("k")] string Keyboard,
    [property: JsonPropertyName("g")] string Gamepad,
    [property: JsonPropertyName("j")] string Joystick,
    [property: JsonPropertyName("m")] string Mode,
    [property: JsonPropertyName("l")] bool Listed);

/// <summary>One installed copy of the game: LIVE, PTU and so on.</summary>
public sealed record GameInstall(string Folder, string Channel, string Version, string Build)
{
    public string BindFile => Path.Combine(Folder, "user", "client", "0", "Profiles", "default", "actionmaps.xml");
    public string Archive => Path.Combine(Folder, "Data.p4k");

    public static GameInstall? Open(string folder)
    {
        if (!File.Exists(Path.Combine(folder, "Data.p4k"))) return null;
        string version = "", build = "";
        try
        {
            using var json = JsonDocument.Parse(File.ReadAllText(Path.Combine(folder, "build_manifest.id")));
            var data = json.RootElement.GetProperty("Data");
            string Get(string name) => data.TryGetProperty(name, out var v) ? v.ToString() : "";
            version = Get("Version");
            build = Get("BuildId");
        }
        catch (Exception e) when (e is IOException or JsonException or KeyNotFoundException or InvalidOperationException or UnauthorizedAccessException) { }
        return new GameInstall(folder, Path.GetFileName(folder.TrimEnd('\\', '/')), version, build);
    }

    /// <summary>Looks in the launcher's own log for where games were put, then in the usual places on every drive.</summary>
    public static List<GameInstall> Find(IEnumerable<string>? extra = null)
    {
        var roots = new List<string>(extra ?? []);
        foreach (var drive in DriveInfo.GetDrives().Where(d => d.DriveType == DriveType.Fixed && d.IsReady))
            foreach (var part in new[] { @"Program Files\Roberts Space Industries\StarCitizen", @"Roberts Space Industries\StarCitizen", @"Games\Roberts Space Industries\StarCitizen", @"Games\StarCitizen", "StarCitizen" })
                roots.Add(Path.Combine(drive.RootDirectory.FullName, part));

        var found = new Dictionary<string, GameInstall>(StringComparer.OrdinalIgnoreCase);
        foreach (var root in roots.Where(Directory.Exists))
            foreach (var folder in Safe(root).Prepend(root))
                if (Open(folder) is { } game) found.TryAdd(Path.GetFullPath(folder), game);
        // The one you play is the one whose keybind file changed last; LIVE wins a tie.
        return [.. found.Values.OrderByDescending(g => File.Exists(g.BindFile)).ThenByDescending(g => g.Channel.Equals("LIVE", StringComparison.OrdinalIgnoreCase)).ThenBy(g => g.Channel)];
    }

    private static string[] Safe(string root)
    {
        try { return Directory.GetDirectories(root); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return []; }
    }

    public static bool IsRunning()
    {
        var all = Process.GetProcessesByName("StarCitizen");
        foreach (var p in all) p.Dispose();
        return all.Length > 0;
    }

    /// <summary>
    /// The game's own list of actions, read from this install so it always matches the patch you have.
    /// Kept in <paramref name="cacheFolder"/> per build, because finding it means scanning a huge index.
    /// </summary>
    public Dictionary<string, Dictionary<string, GameAction>> Actions(string cacheFolder)
    {
        var size = new FileInfo(Archive).Length;
        var cache = Path.Combine(cacheFolder, $"actions-1-{Channel}-{(Build is "" ? "x" : Build)}-{size}.json");
        try
        {
            if (File.Exists(cache) && JsonSerializer.Deserialize<Dictionary<string, Dictionary<string, GameAction>>>(File.ReadAllText(cache)) is { Count: > 0 } kept) return kept;
        }
        catch (Exception e) when (e is JsonException or IOException) { }

        using var archive = new GameArchive(Archive);
        const string name = @"Data\Libs\Config\defaultProfile.xml";
        if (!archive.Read(name).TryGetValue(name, out var raw)) throw new InvalidDataException("The game's list of controls was not where Starbind expects it.");
        var actions = ReadActions(CryXml.Parse(raw));
        if (actions.Count == 0) throw new InvalidDataException("The game's list of controls came back empty.");
        Directory.CreateDirectory(cacheFolder);
        File.WriteAllText(cache, JsonSerializer.Serialize(actions));
        return actions;
    }

    public static Dictionary<string, Dictionary<string, GameAction>> ReadActions(XElement profile)
    {
        var maps = new Dictionary<string, Dictionary<string, GameAction>>();
        foreach (var map in profile.DescendantsAndSelf("actionmap"))
        {
            var list = maps.TryGetValue((string?)map.Attribute("name") ?? "", out var had) ? had : maps[(string?)map.Attribute("name") ?? ""] = [];
            foreach (var a in map.Elements("action"))
            {
                string Get(string device)
                {
                    var plain = ((string?)a.Attribute(device) ?? "").Trim();
                    if (plain != "") return plain;
                    var e = a.Element(device);
                    return ((string?)e?.Attribute("input") ?? (string?)e?.Element("inputdata")?.Attribute("input") ?? "").Trim();
                }
                var keyboard = Get("keyboard");
                list[(string?)a.Attribute("name") ?? ""] = new GameAction(
                    keyboard != "" ? keyboard : Get("mouse"), Get("gamepad"), Get("joystick"),
                    (string?)a.Attribute("activationMode") ?? "", ((string?)a.Attribute("UILabel") ?? "") != "");
            }
        }
        return maps;
    }
}
