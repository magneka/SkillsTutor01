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

    /// <summary>Link target relative to &lt;base href&gt;, so the app also works under a sub path.</summary>
    public static string Href(string path) => path.TrimStart('/');

    /// <summary>Is <paramref name="path"/> (e.g. "/table") the current page? <paramref name="current"/> is the path relative to the base, e.g. "table".</summary>
    public static bool IsCurrent(string path, string current)
    {
        var p = path.Trim('/');
        var c = current.Split('?', '#')[0].Trim('/');
        return c.Equals(p, StringComparison.OrdinalIgnoreCase) || c.StartsWith(p + "/", StringComparison.OrdinalIgnoreCase);
    }
}
