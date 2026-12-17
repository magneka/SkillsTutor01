namespace DesignSystem.Components.Icon;

/// <summary>The icon set: SVG paths on a 24×24 grid. One hidden sprite (<see cref="IconSprite"/>) holds them all; <c>&lt;Icon Name="search" /&gt;</c> refers to it.</summary>
public static class Icons
{
    public static readonly IReadOnlyDictionary<string, string> Paths = new Dictionary<string, string>
    {
        ["search"] = "<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.35-4.35\"/>",
        ["menu"] = "<path d=\"M3 6h18M3 12h18M3 18h18\"/>",
        ["chevron"] = "<path d=\"m6 9 6 6 6-6\"/>",
        ["chevrons"] = "<path d=\"m7 6 5 5 5-5M7 13l5 5 5-5\"/>",
        ["x"] = "<path d=\"M18 6 6 18M6 6l12 12\"/>",
        ["check"] = "<path d=\"M20 6 9 17l-5-5\"/>",
        ["info"] = "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4M12 8h.01\"/>",
        ["alert"] = "<path d=\"M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z\"/><path d=\"M12 9v4M12 17h.01\"/>",
        ["plus"] = "<path d=\"M12 5v14M5 12h14\"/>",
        ["trash"] = "<path d=\"M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6\"/>",
        ["edit"] = "<path d=\"M12 20h9\"/><path d=\"M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z\"/>",
        ["download"] = "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3\"/>",
        ["user"] = "<circle cx=\"12\" cy=\"7\" r=\"4\"/><path d=\"M20 21a8 8 0 0 0-16 0\"/>",
        ["heart"] = "<path d=\"M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z\"/>",
        ["star"] = "<path d=\"m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z\"/>",
        ["arrow"] = "<path d=\"M5 12h14M12 5l7 7-7 7\"/>",
        ["bell"] = "<path d=\"M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9\"/><path d=\"M13.73 21a2 2 0 0 1-3.46 0\"/>",
        ["image"] = "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"8.5\" cy=\"8.5\" r=\"1.5\"/><path d=\"m21 15-5-5L5 21\"/>",
        ["copy"] = "<rect x=\"9\" y=\"9\" width=\"13\" height=\"13\" rx=\"2\"/><path d=\"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1\"/>",
        ["external"] = "<path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3\"/>",
        ["chart"] = "<path d=\"M18 20V10M12 20V4M6 20v-6\"/>",
        ["mail"] = "<rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/><path d=\"m22 6-10 7L2 6\"/>",
        ["sort"] = "<path d=\"m7 9 5-5 5 5\"/><path d=\"m7 15 5 5 5-5\" opacity=\".35\"/>",
        ["bookmark"] = "<path d=\"M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\"/>",
        ["bug"] = "<circle cx=\"12\" cy=\"12\" r=\"5\"/>",
        ["equal"] = "<path d=\"M5 9h14M5 15h14\"/>",
        ["globe"] = "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20\"/>",
    };

    /// <summary>The whole sprite as one SVG string (rendered as markup so the browser parses it in the SVG namespace).</summary>
    public static string Sprite() =>
        "<svg class=\"icon-sprite\" width=\"0\" height=\"0\" aria-hidden=\"true\">" +
        string.Concat(Paths.Select(p => $"<symbol id=\"i-{p.Key}\" viewBox=\"0 0 24 24\">{p.Value}</symbol>")) + "</svg>";
}
