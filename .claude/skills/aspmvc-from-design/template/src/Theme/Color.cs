using System.Globalization;
using System.Text.RegularExpressions;

namespace DesignSystem.Theme;

/// <summary>Colour maths: the same algorithm as the design-system build, so edited config colours give identical scales.</summary>
public static partial class Color
{
    public readonly record struct Rgb(double R, double G, double B, double A = 1);

    public static readonly int[] Steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

    private static readonly Dictionary<int, (string To, double T)> Mix = new()
    {
        [50] = ("#fff", 0.92), [100] = ("#fff", 0.84), [200] = ("#fff", 0.68), [300] = ("#fff", 0.48), [400] = ("#fff", 0.24),
        [600] = ("#000", 0.14), [700] = ("#000", 0.3), [800] = ("#000", 0.46), [900] = ("#000", 0.62),
    };

    [GeneratedRegex("^#([0-9a-fA-F]{3,8})$")] private static partial Regex HexRe();
    [GeneratedRegex(@"^rgba?\(([^)]+)\)$", RegexOptions.IgnoreCase)] private static partial Regex RgbRe();

    public static Rgb? Parse(string? c)
    {
        var s = (c ?? "").Trim();
        var m = HexRe().Match(s);
        if (m.Success)
        {
            var h = m.Groups[1].Value;
            if (h.Length <= 4) h = string.Concat(h.Select(x => $"{x}{x}"));
            if (h.Length < 6) return null;
            int P(int i) => int.Parse(h.AsSpan(i, 2), NumberStyles.HexNumber);
            return new Rgb(P(0), P(2), P(4), h.Length == 8 ? P(6) / 255.0 : 1);
        }
        m = RgbRe().Match(s);
        if (m.Success)
        {
            var p = m.Groups[1].Value.Split([' ', ',', '/'], StringSplitOptions.RemoveEmptyEntries)
                .Select(v => v.EndsWith('%') ? double.Parse(v.TrimEnd('%'), CultureInfo.InvariantCulture) * 2.55 : double.Parse(v, CultureInfo.InvariantCulture)).ToArray();
            if (p.Length < 3) return null;
            return new Rgb(p[0], p[1], p[2], p.Length < 4 ? 1 : p[3] > 1 ? p[3] / 255 : p[3]);
        }
        return null;
    }

    private static string H2(double v) => ((int)Math.Round(Math.Clamp(v, 0, 255), MidpointRounding.AwayFromZero)).ToString("X2");
    public static string ToHex(Rgb c) => "#" + H2(c.R) + H2(c.G) + H2(c.B);
    public static string Hex(string c) => Parse(c) is { } p ? ToHex(p) : c;

    public static string MixColors(string a, string b, double t)
    {
        if (Parse(a) is not { } x || Parse(b) is not { } y) return a;
        return ToHex(new Rgb(x.R + (y.R - x.R) * t, x.G + (y.G - x.G) * t, x.B + (y.B - x.B) * t));
    }

    public static double Lum(string c)
    {
        if (Parse(c) is not { } p) return 0;
        static double F(double v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.Pow((v + 0.055) / 1.055, 2.4); }
        return 0.2126 * F(p.R) + 0.7152 * F(p.G) + 0.0722 * F(p.B);
    }

    public static double Contrast(string a, string b)
    {
        double x = Lum(a), y = Lum(b);
        return (Math.Max(x, y) + 0.05) / (Math.Min(x, y) + 0.05);
    }

    public static bool IsDark(string c) => Lum(c) < 0.18;

    public static string OnColor(string bg, string dark = "#111111", string light = "#FFFFFF") => Contrast(bg, light) >= Contrast(bg, dark) ? light : dark;

    public static string EnsureContrast(string fg, string bg, double min = 4.5)
    {
        if (Contrast(fg, bg) >= min) return Hex(fg);
        var target = IsDark(bg) ? "#FFFFFF" : "#000000";
        for (var t = 0.05; t <= 1; t += 0.05)
        {
            var c = MixColors(fg, target, t);
            if (Contrast(c, bg) >= min) return c;
        }
        return target;
    }

    /// <summary>50–900 shades of a base colour (500 = the base).</summary>
    public static Dictionary<int, string> Scale(string c)
    {
        var o = new Dictionary<int, string> { [500] = Hex(c) };
        foreach (var (k, (to, t)) in Mix) o[k] = MixColors(c, to, t);
        return o;
    }
}
