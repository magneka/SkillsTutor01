using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using DesignSystem.Config;

namespace DesignSystem.Theme;

/// <summary>Computes every CSS variable from design.config.json: raw design-system vars first, then scales from the base colours.</summary>
public sealed partial class ThemeVars(DesignConfig config)
{
    public static readonly string[] Families = ["primary", "secondary", "accent", "extra1", "extra2", "success", "warning", "danger", "info"];

    private Dictionary<string, string>? _vars;
    public IReadOnlyDictionary<string, string> Vars => _vars ??= Compute(config);

    /// <summary>The value of a variable, e.g. <c>Theme["--primary"]</c>; "" when unknown.</summary>
    public string this[string name] => Vars.TryGetValue(name, out var v) ? v : "";

    [GeneratedRegex("serif|slab|garamond|playfair|merriweather|lora|bitter|georgia", RegexOptions.IgnoreCase)] private static partial Regex SerifRe();

    private static string Stack(string? f, bool mono)
    {
        var fall = mono ? "ui-monospace, 'Cascadia Code', Consolas, monospace"
            : SerifRe().IsMatch(f ?? "") && !(f ?? "").Contains("sans", StringComparison.OrdinalIgnoreCase) ? "Georgia, serif" : "system-ui, -apple-system, 'Segoe UI', sans-serif";
        return string.IsNullOrWhiteSpace(f) ? fall : $"'{f.Replace("'", "")}', {fall}";
    }

    public static Dictionary<string, string> Compute(DesignConfig c)
    {
        var v = new Dictionary<string, string>(c.Vars);
        foreach (var n in Families)
        {
            var sc = Color.Scale(c.Color(n));
            v[$"--{n}"] = sc[500];
            foreach (var k in Color.Steps) if (k != 500) v[$"--{n}-{k}"] = sc[k];
            v[$"--{n}-fg"] = Color.OnColor(sc[500], Color.IsDark(c.Color("text")) ? c.Color("text") : "#111111");
            v[$"--{n}-700"] = Color.EnsureContrast(sc[700], sc[50], 4.5);
        }
        string bg = c.Color("bg"), surface = c.Color("surface"), text = c.Color("text"), primary = c.Color("primary");
        var f = c.Fonts;
        var r = c.Shape.Radius;
        foreach (var (k, val) in new Dictionary<string, string>
        {
            ["--bg"] = bg, ["--surface"] = surface, ["--surface-2"] = Color.MixColors(surface, text, 0.04), ["--text"] = text,
            ["--muted"] = Color.EnsureContrast(c.Color("muted"), surface, 4.5), ["--border"] = c.Color("border"),
            ["--link"] = Color.EnsureContrast(primary, bg, 4.5), ["--link-hover"] = Color.EnsureContrast(Color.Scale(primary)[700], bg, 4.5),
            ["--primary-text"] = Color.EnsureContrast(primary, surface, 4.5), ["--focus"] = Color.EnsureContrast(primary, bg, 3), ["--focus-ring"] = Color.MixColors(primary, bg, 0.75),
            ["--font-body"] = Stack(f.Body, false), ["--font-heading"] = Stack(f.Heading, false), ["--font-nav"] = Stack(f.Nav, false),
            ["--font-mono"] = Stack(f.Mono, true), ["--font-accent"] = Stack(f.Accent ?? f.Heading, false),
            ["--body-weight"] = f.BodyWeight.ToString(CultureInfo.InvariantCulture), ["--heading-weight"] = f.HeadingWeight.ToString(CultureInfo.InvariantCulture),
            ["--radius"] = $"min({r}, 20px)", ["--radius-sm"] = $"calc(min({r}, 20px) * .5)", ["--radius-lg"] = $"min({c.Shape.RadiusLg}, 28px)",
            ["--btn-radius"] = c.Shape.BtnRadius, ["--input-radius"] = c.Shape.InputRadius,
        }) v[k] = val;
        return v;
    }

    /// <summary>The variables as one CSS rule. <c>html:root</c> beats every <c>:root</c> rule in the generated CSS, whatever the order.</summary>
    public string Css()
    {
        var sb = new StringBuilder("html:root{");
        foreach (var (k, val) in Vars) sb.Append(k).Append(':').Append(val.Replace("<", "").Replace("}", "")).Append(';');
        return sb.Append('}').ToString();
    }

    /// <summary>Google Fonts URL for the configured families (weights from the design system when known).</summary>
    public static string FontsUrl(DesignConfig c)
    {
        var f = c.Fonts;
        var fams = new[] { f.Body, f.Heading, f.Nav, f.Accent, f.Mono }.Where(x => !string.IsNullOrWhiteSpace(x)).Distinct().Cast<string>();
        return "https://fonts.googleapis.com/css?family=" + string.Join("|", fams.Select(fam =>
        {
            var w = f.Weights.TryGetValue(fam, out var ws) && ws.Count > 0 ? ws : [300, 400, 500, 600, 700];
            return Uri.EscapeDataString(fam).Replace("%20", "+") + ":" + string.Join(",", w.Select(x => x.ToString(CultureInfo.InvariantCulture)).Concat(w.Select(x => $"{x}i")));
        })) + "&display=swap";
    }
}
