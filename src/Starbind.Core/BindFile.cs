using System.Text;
using System.Text.Json.Serialization;
using System.Xml;
using System.Xml.Linq;

namespace Starbind;

/// <summary>A button the player set. Type is kb, gp or js; keyboard and mouse share kb, as they share one column in the game.</summary>
public sealed record Bind(
    [property: JsonPropertyName("map")] string Map,
    [property: JsonPropertyName("action")] string Action,
    [property: JsonPropertyName("type")] string Type,
    [property: JsonPropertyName("input")] string Input,
    [property: JsonPropertyName("mode")] string? Mode = null,
    [property: JsonPropertyName("tap")] string? MultiTap = null);

/// <summary>A joystick slot in the file. The game matches it to a real stick by the id in its product name.</summary>
public sealed record StickSlot([property: JsonPropertyName("n")] int Number, [property: JsonPropertyName("product")] string Product);

/// <summary>Turning one movement upside down, or changing its curve. Null leaves that part as it is in the file.</summary>
public sealed record AxisOption(
    [property: JsonPropertyName("n")] int Number,
    [property: JsonPropertyName("option")] string Option,
    [property: JsonPropertyName("invert")] bool? Invert = null,
    [property: JsonPropertyName("exponent")] double? Exponent = null);

public sealed record DeadZone(
    [property: JsonPropertyName("product")] string Product,
    [property: JsonPropertyName("axis")] string Axis,
    [property: JsonPropertyName("size")] double Size);

public sealed record Changes(
    [property: JsonPropertyName("binds")] List<Bind>? Binds = null,
    [property: JsonPropertyName("sticks")] List<StickSlot>? Sticks = null,
    [property: JsonPropertyName("options")] List<AxisOption>? Options = null,
    [property: JsonPropertyName("deadzones")] List<DeadZone>? DeadZones = null);

/// <summary>
/// The game's keybind file, actionmaps.xml. Only what is asked for is changed: everything else in the
/// file is written back as it was, and the old file is always copied first.
/// </summary>
public static class BindFile
{
    public const string BackupFolderName = "Starbind Backups";

    public static (List<Bind> Binds, List<StickSlot> Sticks) Load(string path)
    {
        var profile = Profile(XDocument.Load(path));
        var binds = new List<Bind>();
        foreach (var map in profile.Elements("actionmap"))
            foreach (var action in map.Elements("action"))
                foreach (var r in action.Elements("rebind"))
                {
                    var input = (string?)r.Attribute("input") ?? "";
                    if (TypeOf(input) is { } type) binds.Add(new Bind((string?)map.Attribute("name") ?? "", (string?)action.Attribute("name") ?? "", type, input, (string?)r.Attribute("activationMode"), (string?)r.Attribute("multiTap")));
                }
        var sticks = profile.Elements("options").Where(o => (string?)o.Attribute("type") == "joystick")
            .Select(o => new StickSlot((int?)o.Attribute("instance") ?? 0, (string?)o.Attribute("Product") ?? "")).ToList();
        return (binds, sticks);
    }

    public static string? TypeOf(string input) =>
        input.StartsWith("kb", StringComparison.Ordinal) || input.StartsWith("mo", StringComparison.Ordinal) ? "kb" :
        input.StartsWith("gp", StringComparison.Ordinal) ? "gp" :
        input.StartsWith("js", StringComparison.Ordinal) ? "js" : null;

    /// <summary>Applies the changes and returns where the old file was copied to.</summary>
    public static string Save(string path, Changes changes)
    {
        var doc = XDocument.Load(path);
        var profile = Profile(doc);

        foreach (var b in changes.Binds ?? [])
        {
            if (b.Map == "" || b.Action == "" || TypeOf(b.Input) != b.Type) throw new InvalidDataException($"Starbind made a bad entry for {b.Map}/{b.Action}. Nothing was saved.");
            var map = Named(profile, "actionmap", b.Map);
            var action = Named(map, "action", b.Action);
            var old = action.Elements("rebind").Where(r => TypeOf((string?)r.Attribute("input") ?? "") == b.Type).ToList();
            var rebind = old.FirstOrDefault();
            foreach (var spare in old.Skip(1)) spare.Remove();
            if (rebind is null) action.Add(rebind = new XElement("rebind"));
            rebind.SetAttributeValue("input", b.Input);
            rebind.SetAttributeValue("activationMode", b.Mode);
            rebind.SetAttributeValue("multiTap", b.MultiTap);
        }

        foreach (var s in changes.Sticks ?? []) Stick(profile, s.Number).SetAttributeValue("Product", s.Product);

        foreach (var o in changes.Options ?? [])
        {
            var stick = Stick(profile, o.Number);
            var e = stick.Element(o.Option);
            if (e is null) stick.Add(e = new XElement(o.Option));
            if (o.Invert is { } invert) e.SetAttributeValue("invert", invert ? "1" : null);
            if (o.Exponent is { } x) e.SetAttributeValue("exponent", Math.Abs(x - 1) < 0.001 ? null : x.ToString("0.###", System.Globalization.CultureInfo.InvariantCulture));
            if (!e.HasAttributes && !e.HasElements) e.Remove();
        }

        foreach (var d in changes.DeadZones ?? [])
        {
            var device = profile.Elements("deviceoptions").FirstOrDefault(x => ProductId((string?)x.Attribute("name")) is { } id && id == ProductId(d.Product));
            if (device is null) profile.AddFirst(device = new XElement("deviceoptions", new XAttribute("name", d.Product)));
            var axis = device.Elements("option").FirstOrDefault(x => (string?)x.Attribute("input") == d.Axis);
            if (axis is null) device.Add(axis = new XElement("option", new XAttribute("input", d.Axis)));
            axis.SetAttributeValue("deadzone", d.Size.ToString("0.####", System.Globalization.CultureInfo.InvariantCulture));
        }

        var backup = Backup(path);
        Replace(path, doc);
        Check(path, changes);
        return backup;
    }

    private static void Replace(string path, XDocument doc)
    {
        var fresh = path + ".starbind";
        var settings = new XmlWriterSettings { Indent = true, IndentChars = " ", OmitXmlDeclaration = doc.Declaration is null, Encoding = new UTF8Encoding(false) };
        using (var writer = XmlWriter.Create(fresh, settings)) doc.Save(writer);
        _ = Profile(XDocument.Load(fresh));
        File.Move(fresh, path, true);
    }

    /// <summary>Reads the file back, so "saved" means the game's file really says what was asked.</summary>
    private static void Check(string path, Changes changes)
    {
        var now = Load(path).Binds.GroupBy(b => (b.Map, b.Action, b.Type)).ToDictionary(g => g.Key, g => g.First().Input);
        var last = (changes.Binds ?? []).GroupBy(b => (b.Map, b.Action, b.Type)).Select(g => g.Last());
        foreach (var b in last)
            if (!now.TryGetValue((b.Map, b.Action, b.Type), out var input) || input != b.Input) throw new IOException("The keybind file didn't take every change. Your old one is in the Starbind Backups folder.");
    }

    public static string Backup(string path)
    {
        var folder = Path.Combine(Path.GetDirectoryName(path)!, BackupFolderName);
        Directory.CreateDirectory(folder);
        var stamp = DateTime.Now.ToString("yyyyMMdd-HHmmss");
        var target = Path.Combine(folder, $"actionmaps-{stamp}.xml");
        for (int i = 2; File.Exists(target); i++) target = Path.Combine(folder, $"actionmaps-{stamp}-{i}.xml");
        File.Copy(path, target);
        return target;
    }

    public static List<string> Backups(string path)
    {
        var folder = Path.Combine(Path.GetDirectoryName(path)!, BackupFolderName);
        return Directory.Exists(folder) ? [.. Directory.GetFiles(folder, "*.xml").OrderByDescending(File.GetLastWriteTimeUtc).ThenByDescending(x => x)] : [];
    }

    /// <summary>Puts an older file back, after copying the current one.</summary>
    public static void Restore(string path, string backup)
    {
        if (!Backups(path).Contains(backup, StringComparer.OrdinalIgnoreCase)) throw new FileNotFoundException("That older setup is no longer there.");
        _ = Profile(XDocument.Load(backup));
        var fresh = path + ".starbind";
        File.Copy(backup, fresh, true);
        Backup(path);
        File.Move(fresh, path, true);
    }

    private static XElement Profile(XDocument doc) =>
        doc.Root is { } root && root.Name == "ActionMaps" && root.Elements("ActionProfiles").OrderByDescending(p => (string?)p.Attribute("profileName") == "default").FirstOrDefault() is { } profile ? profile
        : throw new InvalidDataException("This isn't a Star Citizen keybind file Starbind can read.");

    private static XElement Named(XElement parent, string kind, string name)
    {
        var e = parent.Elements(kind).FirstOrDefault(x => (string?)x.Attribute("name") == name);
        if (e is null) parent.Add(e = new XElement(kind, new XAttribute("name", name)));
        return e;
    }

    private static XElement Stick(XElement profile, int number)
    {
        var e = profile.Elements("options").FirstOrDefault(o => (string?)o.Attribute("type") == "joystick" && (int?)o.Attribute("instance") == number);
        if (e is not null) return e;
        e = new XElement("options", new XAttribute("type", "joystick"), new XAttribute("instance", number));
        if (profile.Elements("options").LastOrDefault() is { } last) last.AddAfterSelf(e); else profile.AddFirst(e);
        return e;
    }

    /// <summary>The {0200231D-…} part, which is how the game recognises a stick.</summary>
    public static string? ProductId(string? product)
    {
        int a = product?.LastIndexOf('{') ?? -1, b = product?.LastIndexOf('}') ?? -1;
        return a >= 0 && b > a ? product![a..(b + 1)].ToUpperInvariant() : null;
    }
}
