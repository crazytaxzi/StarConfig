using System.Xml.Linq;

namespace StarConfig;

public static class StarbindProfileXml
{
    public static XElement? FindKeybindContainer(XDocument document)
    {
        var exported = document.Descendants()
            .FirstOrDefault(element => element.Name.LocalName.Equals("ActionProfiles", StringComparison.OrdinalIgnoreCase));
        if (exported is not null && HasKeybindActions(exported)) return exported;

        return document.Root?.DescendantsAndSelf()
            .FirstOrDefault(HasKeybindActions);
    }

    public static bool HasKeybindActions(XElement container) => container.Elements()
        .Where(element => element.Name.LocalName.Equals("actionmap", StringComparison.OrdinalIgnoreCase))
        .SelectMany(map => map.Elements().Where(element => element.Name.LocalName.Equals("action", StringComparison.OrdinalIgnoreCase)))
        .Any(action => action.Elements().Any(element =>
            element.Name.LocalName.Equals("rebind", StringComparison.OrdinalIgnoreCase)
            && element.Attribute("input") is not null));
}
