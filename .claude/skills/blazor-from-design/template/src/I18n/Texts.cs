using System.Globalization;
using System.Text.RegularExpressions;
using DesignSystem.Config;

namespace DesignSystem.I18n;

/// <summary>
/// Translator for one language (i18next rules): <c>ns:key</c>, <c>{{x}}</c> interpolation,
/// <c>_one</c>/<c>_other</c> plurals from <c>count</c>, fallback language → nb → en, and the key itself when missing.
/// The layout cascades a new instance when the language changes, so every component that uses it re-renders (no reload).
/// <code>T["title"]   T.T("common:form.minLength", ("n", 2))   T.Page("table")["c.name"]</code>
/// </summary>
public sealed partial class Texts
{
    private readonly TextCatalog _catalog;
    private readonly string _ns;

    public string Language { get; }
    /// <summary>Culture for numbers, dates and sorting (ICU): nb-NO, nn-NO or en-GB.</summary>
    public CultureInfo Culture { get; }

    public Texts(TextCatalog catalog, string language, string ns = "common")
    {
        _catalog = catalog;
        _ns = ns;
        Language = I18nInfo.Locales.ContainsKey(language) ? language : "nb";
        Culture = CultureInfo.GetCultureInfo(I18nInfo.Locales[Language]);
    }

    /// <summary>A translator whose default namespace is a page's (falls back to "common").</summary>
    public Texts Page(string ns) => new(_catalog, Language, ns);

    public string this[string key] => T(key);

    [GeneratedRegex(@"\{\{\s*(\w+)\s*\}\}")] private static partial Regex Interp();

    public string T(string key, params (string Name, object? Value)[] args)
    {
        var values = args.ToDictionary(a => a.Name, a => a.Value);
        string ns = _ns, k = key;
        var colon = key.IndexOf(':');
        if (colon > 0) { ns = key[..colon]; k = key[(colon + 1)..]; }
        var text = Lookup(ns, k, values) ?? (colon < 0 && ns != "common" ? Lookup("common", k, values) : null);
        if (text is null) return key;
        return Interp().Replace(text, m => values.TryGetValue(m.Groups[1].Value, out var v) ? Format(v) : m.Value);
    }

    private string? Lookup(string ns, string key, Dictionary<string, object?> values)
    {
        foreach (var lang in new[] { Language, "nb", "en" }.Distinct())
        {
            if (values.TryGetValue("count", out var c) && c is not null)
            {
                var n = Convert.ToDouble(c, CultureInfo.InvariantCulture);
                if (_catalog.Find(lang, ns, $"{key}_{(n == 1 ? "one" : "other")}") is { } p) return p;
            }
            if (_catalog.Find(lang, ns, key) is { } s) return s;
        }
        return null;
    }

    private static string Format(object? v) => v switch
    {
        null => "",
        IFormattable f => f.ToString(null, CultureInfo.InvariantCulture),
        _ => v.ToString() ?? "",
    };
}
