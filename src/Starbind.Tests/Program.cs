using System.Buffers.Binary;
using System.Text;
using System.Xml.Linq;
using Starbind;

// Checks the parts that touch the player's files: reading the game's archive, and changing its keybind file.
if (args is ["--make-game", var where])
{
    // A pretend install, so the build can open the real window on something.
    Directory.CreateDirectory(Path.Combine(where, "user", "client", "0", "Profiles", "default"));
    File.WriteAllText(Path.Combine(where, "build_manifest.id"), """{"Data":{"Version":"5.0.0.1","BuildId":"test"}}""");
    File.WriteAllText(Path.Combine(where, "user", "client", "0", "Profiles", "default", "actionmaps.xml"), """<ActionMaps><ActionProfiles version="1" optionsVersion="2" rebindVersion="2" profileName="default"/></ActionMaps>""");
    var list = XElement.Parse("""<profile><actionmap name="spaceship_movement"><action name="v_afterburner" keyboard="lshift" UILabel="@x"/></actionmap></profile>""");
    Pack.Archive(Path.Combine(where, "Data.p4k"), [("Data\\Libs\\Config\\defaultProfile.xml", Pack.CryXml(list))]);
    return 0;
}

int failed = 0;
void Test(string name, Action body)
{
    try { body(); Console.WriteLine($"ok    {name}"); }
    catch (Exception e) { failed++; Console.WriteLine($"FAIL  {name}: {e.Message}"); }
}
void Same<T>(T want, T got, string what = "value") { if (!Equals(want, got)) throw new Exception($"{what}: expected '{want}', got '{got}'"); }

var temp = Directory.CreateTempSubdirectory("starbind-tests").FullName;
const string Sample = """
<ActionMaps>
 <ActionProfiles version="1" optionsVersion="2" rebindVersion="2" profileName="default">
  <deviceoptions name=" VKBsim Gladiator EVO L    {0201231D-0000-0000-0000-504944564944}">
   <option input="x" deadzone="0.1485"/>
  </deviceoptions>
  <options type="keyboard" instance="1" Product="Keyboard  {6F1D2B61-D5A0-11CF-BFC7-444553540000}"/>
  <options type="joystick" instance="1" Product=" VKBsim Gladiator EVO R    {0200231D-0000-0000-0000-504944564944}">
   <flight_move_yaw invert="1"/>
  </options>
  <options type="joystick" instance="2"/>
  <modifiers />
  <actionmap name="spaceship_movement">
   <action name="v_pitch"><rebind input="js1_y"/></action>
   <action name="v_atc_request"><rebind input="kb1_ "/><rebind input="js1_button4" multiTap="2"/></action>
  </actionmap>
 </ActionProfiles>
</ActionMaps>
""";
string File_(string name) { var p = Path.Combine(temp, name, "actionmaps.xml"); Directory.CreateDirectory(Path.GetDirectoryName(p)!); File.WriteAllText(p, Sample); return p; }

Test("reads binds and stick slots", () =>
{
    var (binds, sticks) = BindFile.Load(File_("read"));
    Same(3, binds.Count);
    Same(new Bind("spaceship_movement", "v_atc_request", "js", "js1_button4", null, "2"), binds[2]);
    Same("kb1_ ", binds[1].Input);
    Same(2, sticks.Count);
});
Test("changes one device's button and leaves the others alone", () =>
{
    var p = File_("change");
    BindFile.Save(p, new Changes([new("spaceship_movement", "v_atc_request", "js", "js1_button9")]));
    var binds = BindFile.Load(p).Binds;
    Same(3, binds.Count);
    Same(new Bind("spaceship_movement", "v_atc_request", "js", "js1_button9"), binds[2]);
    Same("kb1_ ", binds[1].Input);
    Same("js1_y", binds[0].Input);
});
Test("adds lists and actions the file never had", () =>
{
    var p = File_("add");
    BindFile.Save(p, new Changes([new("lights_controller", "v_lights", "js", "js2_button3", "delayed_press"), new("lights_controller", "v_lights", "kb", "kb1_ ")]));
    var lights = BindFile.Load(p).Binds.Where(b => b.Action == "v_lights").ToList();
    Same(2, lights.Count);
    Same("delayed_press", lights[0].Mode);
});
Test("keeps everything it wasn't asked to touch", () =>
{
    var p = File_("keep");
    BindFile.Save(p, new Changes(Options: [new(1, "flight_strafe_longitudinal", true)]));
    var x = XDocument.Load(p).Root!.Element("ActionProfiles")!;
    Same("0.1485", (string?)x.Element("deviceoptions")!.Element("option")!.Attribute("deadzone"));
    var stick = x.Elements("options").First(o => (string?)o.Attribute("instance") == "1" && (string?)o.Attribute("type") == "joystick");
    Same("1", (string?)stick.Element("flight_move_yaw")!.Attribute("invert"));
    Same("1", (string?)stick.Element("flight_strafe_longitudinal")!.Attribute("invert"));
    BindFile.Save(p, new Changes(Options: [new(1, "flight_move_yaw", false)]));
    Same(null, XDocument.Load(p).Descendants("flight_move_yaw").FirstOrDefault());
});
Test("matches dead zones by the stick's id, not its spacing", () =>
{
    var p = File_("dead");
    BindFile.Save(p, new Changes(DeadZones: [new("VKBsim Gladiator EVO L  {0201231d-0000-0000-0000-504944564944}", "y", 0.05)]));
    var x = XDocument.Load(p);
    Same(1, x.Descendants("deviceoptions").Count());
    Same(2, x.Descendants("deviceoptions").Single().Elements().Count());
});
Test("copies the old file first, and can put it back", () =>
{
    var p = File_("backup");
    var copy = BindFile.Save(p, new Changes([new("player", "reload", "kb", "kb1_h")]));
    Same(Sample, File.ReadAllText(copy));
    BindFile.Restore(p, copy);
    Same(Sample, File.ReadAllText(p));
    Same(2, BindFile.Backups(p).Count);
});
Test("a bad entry saves nothing", () =>
{
    var p = File_("bad");
    try { BindFile.Save(p, new Changes([new("player", "reload", "js", "kb1_h")])); throw new Exception("it was accepted"); }
    catch (InvalidDataException) { }
    Same(Sample, File.ReadAllText(p));
    Same(0, BindFile.Backups(p).Count);
});
Test("refuses a file that isn't a keybind file", () =>
{
    var p = File_("other");
    File.WriteAllText(p, "<Something/>");
    try { BindFile.Save(p, new Changes()); throw new Exception("it was accepted"); } catch (InvalidDataException) { }
    Same("<Something/>", File.ReadAllText(p));
});
Test("finds a file inside a ZIP64, Zstandard game archive", () =>
{
    var folder = Path.Combine(temp, "StarCitizen", "LIVE");
    Directory.CreateDirectory(folder);
    File.WriteAllText(Path.Combine(folder, "build_manifest.id"), """{"Data":{"Version":"5.0.1","BuildId":"77"}}""");
    var profile = Pack.CryXml(XElement.Parse("""<profile><actionmap name="player"><action name="reload" activationMode="tap" keyboard="r" gamepad="x" joystick=" " UILabel="@ui"/><action name="attack1" mouse="mouse1"><gamepad input="triggerr_btn"/></action></actionmap></profile>"""));
    Pack.Archive(Path.Combine(folder, "Data.p4k"), [("Data\\Other.bin", new byte[5000]), ("Data\\Libs\\Config\\defaultProfile.xml", profile), ("Data\\Last.bin", new byte[70])]);
    var game = GameInstall.Find([Path.Combine(temp, "StarCitizen")]).Single(g => g.Folder.StartsWith(temp));
    Same("5.0.1", game.Version);
    for (int i = 0; i < 2; i++) // the second time comes from the cache
    {
        var actions = game.Actions(Path.Combine(temp, "cache"));
        Same(new GameAction("r", "x", "", "tap", true), actions["player"]["reload"]);
        Same(new GameAction("mouse1", "triggerr_btn", "", "", false), actions["player"]["attack1"]);
    }
});

Directory.Delete(temp, true);
Console.WriteLine(failed == 0 ? "All good." : $"{failed} failed.");
return failed == 0 ? 0 : 1;

/// <summary>Builds tiny copies of the game's formats, so the tests need no game files.</summary>
static class Pack
{
    public static byte[] CryXml(XElement root)
    {
        var all = root.DescendantsAndSelf().ToList();
        var text = new MemoryStream();
        var seen = new Dictionary<string, uint>();
        uint Str(string s) { if (seen.TryGetValue(s, out var at)) return at; at = seen[s] = (uint)text.Length; text.Write(Encoding.UTF8.GetBytes(s + "\0")); return at; }
        var nodes = new MemoryStream(); var attributes = new MemoryStream(); uint n = 0;
        foreach (var e in all)
        {
            var w = new BinaryWriter(nodes); w.Write(Str(e.Name.LocalName)); w.Write(0u); w.Write((ushort)e.Attributes().Count()); w.Write((ushort)e.Elements().Count());
            w.Write(e.Parent is null ? -1 : all.IndexOf(e.Parent)); w.Write(n); w.Write(0u); w.Write(0u);
            foreach (var a in e.Attributes()) { var aw = new BinaryWriter(attributes); aw.Write(Str(a.Name.LocalName)); aw.Write(Str(a.Value)); n++; }
        }
        var o = new MemoryStream(); var b = new BinaryWriter(o);
        uint start = 44, at2 = start + (uint)nodes.Length, at3 = at2 + (uint)attributes.Length;
        b.Write("CryXmlB\0"u8); b.Write(at3 + (uint)text.Length); b.Write(start); b.Write((uint)all.Count); b.Write(at2); b.Write(n); b.Write(at3); b.Write(0u); b.Write(at3); b.Write((uint)text.Length);
        nodes.WriteTo(o); attributes.WriteTo(o); text.WriteTo(o);
        return o.ToArray();
    }

    public static void Archive(string path, (string Name, byte[] Data)[] files)
    {
        using var f = File.Create(path); var w = new BinaryWriter(f); var index = new MemoryStream(); var iw = new BinaryWriter(index);
        using var zstd = new ZstdSharp.Compressor();
        foreach (var (name, data) in files)
        {
            var n = Encoding.UTF8.GetBytes(name); var packed = zstd.Wrap(data).ToArray(); long at = f.Position;
            w.Write(0x04034b50u); w.Write(new byte[22]); w.Write((ushort)n.Length); w.Write((ushort)3); w.Write(n); w.Write(new byte[3]); w.Write(packed);
            iw.Write(0x02014b50u); iw.Write(new byte[6]); iw.Write((ushort)100); iw.Write(new byte[8]); iw.Write(uint.MaxValue); iw.Write(uint.MaxValue); iw.Write((ushort)n.Length); iw.Write((ushort)28); iw.Write((ushort)0);
            iw.Write(new byte[8]); iw.Write(uint.MaxValue); iw.Write(n); iw.Write((ushort)1); iw.Write((ushort)24); iw.Write((long)data.Length); iw.Write((long)packed.Length); iw.Write(at);
        }
        long start = f.Position; index.WriteTo(f); long record = f.Position;
        w.Write(0x06064b50u); w.Write(44L); w.Write(new byte[12]); w.Write((long)files.Length); w.Write((long)files.Length); w.Write(index.Length); w.Write(start);
        w.Write(0x07064b50u); w.Write(0u); w.Write(record); w.Write(1u);
        w.Write(0x06054b50u); w.Write(new byte[18]);
    }
}
