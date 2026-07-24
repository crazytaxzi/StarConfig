using System.Windows.Media.Imaging;
using System.IO.Packaging;
using System.Windows;

namespace StarConfig;

public static class StarbindProductArtwork
{
    private static readonly IReadOnlyDictionary<string, string> Assets = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
    {
        ["vkb-gladiator"] = "vkb-gladiator.png",
        ["vkb-stecs"] = "vkb-stecs.png",
        ["logitech-rudder"] = "logitech-rudder.png",
        ["t16000"] = "t16000.png",
        ["virpil-stick"] = "virpil.png"
    };

    public static BitmapImage? Load(string templateId)
    {
        if (!Assets.TryGetValue(templateId, out var fileName)) return null;
        _ = PackUriHelper.UriSchemePack;
        Application.ResourceAssembly ??= typeof(StarbindProductArtwork).Assembly;
        var image = new BitmapImage();
        image.BeginInit();
        image.CacheOption = BitmapCacheOption.OnLoad;
        image.UriSource = new Uri($"pack://application:,,,/Starbind;component/Assets/Devices/{fileName}", UriKind.Absolute);
        image.EndInit();
        image.Freeze();
        return image;
    }
}
