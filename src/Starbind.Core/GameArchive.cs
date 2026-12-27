using System.Buffers.Binary;
using System.IO.Compression;
using System.Text;
using System.Xml.Linq;

namespace Starbind;

/// <summary>
/// Reads single files out of Star Citizen's Data.p4k, which is a very large ZIP64 archive whose
/// entries are usually compressed with Zstandard (method 100). Opened read-only and shared, so it
/// never gets in the way of the game or the launcher.
/// </summary>
public sealed class GameArchive : IDisposable
{
    private readonly FileStream _file;

    public GameArchive(string path) =>
        _file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete, 1 << 16);

    public void Dispose() => _file.Dispose();

    private sealed record Entry(int Method, long Packed, long Size, long Offset);

    /// <summary>Reads every requested file in one pass over the index. Names use backslashes and ignore case.</summary>
    public Dictionary<string, byte[]> Read(params string[] names)
    {
        var found = Find(names);
        return found.ToDictionary(x => x.Key, x => Extract(x.Value), StringComparer.OrdinalIgnoreCase);
    }

    private Dictionary<string, Entry> Find(string[] names)
    {
        var (start, size) = Index();
        var wanted = names.ToDictionary(n => n.ToLowerInvariant(), n => n);
        var lengths = names.Select(n => n.Length).ToHashSet();
        var found = new Dictionary<string, Entry>(StringComparer.OrdinalIgnoreCase);

        // The index is hundreds of megabytes, so walk it in blocks and carry the cut-off entry over.
        var block = new byte[8 << 20];
        int kept = 0;
        long left = size;
        _file.Position = start;
        while (left > 0 && found.Count < names.Length)
        {
            int got = _file.Read(block, kept, (int)Math.Min(block.Length - kept, left));
            if (got == 0) break;
            left -= got;
            int have = kept + got, at = 0;
            while (have - at >= 46)
            {
                var h = block.AsSpan(at, have - at);
                if (BinaryPrimitives.ReadUInt32LittleEndian(h) != 0x02014b50) throw new InvalidDataException("The game's archive index looks different from what Starbind expects.");
                int nameLength = U16(h, 28), extraLength = U16(h, 30), whole = 46 + nameLength + extraLength + U16(h, 32);
                if (h.Length < whole) break;
                if (lengths.Contains(nameLength))
                {
                    var name = Encoding.UTF8.GetString(h.Slice(46, nameLength)).Replace('/', '\\');
                    if (wanted.TryGetValue(name.ToLowerInvariant(), out var asked)) found[asked] = Parse(h, h.Slice(46 + nameLength, extraLength));
                }
                at += whole;
            }
            kept = have - at;
            Buffer.BlockCopy(block, at, block, 0, kept);
        }
        return found;
    }

    private static Entry Parse(ReadOnlySpan<byte> h, ReadOnlySpan<byte> extra)
    {
        long packed = U32(h, 20), size = U32(h, 24), offset = U32(h, 42);
        while (extra.Length >= 4)
        {
            int id = U16(extra, 0), length = U16(extra, 2);
            if (extra.Length < 4 + length) break;
            if (id == 1)
            {
                var z = extra.Slice(4, length);
                if (size == uint.MaxValue) { size = I64(z); z = z[8..]; }
                if (packed == uint.MaxValue) { packed = I64(z); z = z[8..]; }
                if (offset == uint.MaxValue) offset = I64(z);
                break;
            }
            extra = extra[(4 + length)..];
        }
        return new Entry(U16(h, 10), packed, size, offset);
    }

    private byte[] Extract(Entry e)
    {
        if (e.Packed > 64 << 20 || e.Size > 64 << 20) throw new InvalidDataException("A file in the game's archive is far bigger than expected.");
        var head = new byte[30];
        _file.Position = e.Offset;
        _file.ReadExactly(head);
        _file.Position = e.Offset + 30 + U16(head, 26) + U16(head, 28);
        var packed = new byte[e.Packed];
        _file.ReadExactly(packed);
        switch (e.Method)
        {
            case 0: return packed;
            case 8:
                using (var inflate = new DeflateStream(new MemoryStream(packed), CompressionMode.Decompress))
                using (var plain = new MemoryStream()) { inflate.CopyTo(plain); return plain.ToArray(); }
            case 93 or 100:
                using (var zstd = new ZstdSharp.Decompressor()) return zstd.Unwrap(packed, (int)e.Size).ToArray();
            default: throw new InvalidDataException($"The game's archive uses a packing method Starbind doesn't know ({e.Method}).");
        }
    }

    private (long Start, long Size) Index()
    {
        var tail = new byte[(int)Math.Min(_file.Length, 65_600)];
        _file.Position = _file.Length - tail.Length;
        _file.ReadExactly(tail);
        int zip64 = tail.AsSpan().LastIndexOf("PK\x06\x07"u8);
        if (zip64 >= 0)
        {
            var record = new byte[56];
            _file.Position = I64(tail.AsSpan(zip64 + 8));
            _file.ReadExactly(record);
            return (I64(record.AsSpan(48)), I64(record.AsSpan(40)));
        }
        int end = tail.AsSpan().LastIndexOf("PK\x05\x06"u8);
        if (end < 0) throw new InvalidDataException("The game's archive could not be read.");
        return (U32(tail.AsSpan(end), 16), U32(tail.AsSpan(end), 12));
    }

    private static int U16(ReadOnlySpan<byte> b, int at) => BinaryPrimitives.ReadUInt16LittleEndian(b[at..]);
    private static uint U32(ReadOnlySpan<byte> b, int at) => BinaryPrimitives.ReadUInt32LittleEndian(b[at..]);
    private static long I64(ReadOnlySpan<byte> b) => BinaryPrimitives.ReadInt64LittleEndian(b);
}

/// <summary>Turns the game's packed "CryXmlB" files, or plain XML, into an ordinary XML tree.</summary>
public static class CryXml
{
    public static XElement Parse(byte[] data)
    {
        if (!data.AsSpan().StartsWith("CryXmlB"u8))
            return XDocument.Load(new MemoryStream(data)).Root ?? throw new InvalidDataException("Empty game file.");

        uint U(int at) => BinaryPrimitives.ReadUInt32LittleEndian(data.AsSpan(at));
        int nodes = (int)U(12), count = (int)U(16), attributes = (int)U(20), strings = (int)U(36);
        string Text(uint at)
        {
            var rest = data.AsSpan(strings + (int)at);
            return Encoding.UTF8.GetString(rest[..rest.IndexOf((byte)0)]);
        }
        var all = new XElement[count];
        for (int i = 0; i < count; i++)
        {
            int p = nodes + i * 28;
            var e = all[i] = new XElement(Text(U(p)));
            int n = BinaryPrimitives.ReadUInt16LittleEndian(data.AsSpan(p + 8)), first = (int)U(p + 16);
            for (int j = 0; j < n; j++) e.SetAttributeValue(Text(U(attributes + (first + j) * 8)), Text(U(attributes + (first + j) * 8 + 4)));
            int parent = (int)U(p + 12);
            if (i > 0 && parent >= 0) all[parent].Add(e);
        }
        return all[0];
    }
}
