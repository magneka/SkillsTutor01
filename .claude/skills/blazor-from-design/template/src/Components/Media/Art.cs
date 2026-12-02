using System.Globalization;
using DesignSystem.Theme;

namespace DesignSystem.Components.Media;

/// <summary>On-brand placeholder images as self-contained SVG data URIs, coloured with the theme tokens.</summary>
public static class Art
{
    private static string N(double v) => Math.Round(v, 2).ToString("0.##", CultureInfo.InvariantCulture);

    public static string Image(ThemeVars theme, int i, int w = 800, int h = 600)
    {
        var c = new[] { "--primary", "--secondary", "--accent", "--extra1", "--extra2", "--primary-300", "--accent-300" }.Select(n => theme[n] is { Length: > 0 } v ? v : "#888888").ToArray();
        string a = c[i % 5], b = c[(i + 2) % 7], d = c[(i + 4) % 7];
        var svg = $"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 {w} {h}\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"{a}\"/><stop offset=\"1\" stop-color=\"{b}\"/></linearGradient></defs>" +
            $"<rect width=\"{w}\" height=\"{h}\" fill=\"url(#g)\"/><circle cx=\"{N(w * (0.2 + i % 3 * 0.25))}\" cy=\"{N(h * 0.32)}\" r=\"{N(h * 0.14)}\" fill=\"{d}\" opacity=\".9\"/>" +
            $"<path d=\"M0 {h} L{N(w * 0.3)} {N(h * (0.45 + i % 2 * 0.1))} L{N(w * 0.55)} {N(h * 0.75)} L{N(w * 0.75)} {N(h * 0.5)} L{w} {N(h * 0.8)} V{h}Z\" fill=\"{c[1]}\" opacity=\".55\"/>" +
            $"<path d=\"M0 {h} L{N(w * 0.25)} {N(h * 0.7)} L{N(w * 0.6)} {N(h * 0.9)} L{w} {N(h * 0.65)} V{h}Z\" fill=\"{c[1]}\" opacity=\".8\"/></svg>";
        return "data:image/svg+xml," + Uri.EscapeDataString(svg);
    }
}
