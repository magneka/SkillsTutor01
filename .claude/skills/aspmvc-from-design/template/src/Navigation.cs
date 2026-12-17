namespace DesignSystem;

/// <summary>Menu structure: groups with pages (dropdowns) and single pages. Labels come from common i18n "menu.&lt;key&gt;".</summary>
public static class Navigation
{
    public sealed record NavPage(string Key, string Path);

    public sealed record NavEntry(string Key, string? Path = null, IReadOnlyList<NavPage>? Children = null)
    {
        public bool IsGroup => Children is { Count: > 0 };
    }

    public static readonly IReadOnlyList<NavEntry> Nav =
    [
        new("foundations", Children: [new("colors", "/colors"), new("typography", "/typography"), new("grid", "/grid")]),
        new("components", Children: [new("buttons", "/buttons"), new("tabs", "/tabs"), new("forms", "/forms"), new("table", "/table"), new("board", "/board"), new("modals", "/modals"), new("spinner", "/spinner")]),
        new("content", Children: [new("panels", "/panels"), new("media", "/media")]),
        new("dashboard", "/dashboard"),
        new("headerFooter", "/header-footer"),
    ];

    public static readonly IReadOnlyList<NavPage> AllPages = Nav.SelectMany(e => e.IsGroup ? e.Children! : [new NavPage(e.Key, e.Path!)]).ToList();

    public static bool IsCurrent(string path, string current) =>
        current.Equals(path, StringComparison.OrdinalIgnoreCase) || current.StartsWith(path + "/", StringComparison.OrdinalIgnoreCase);
}
