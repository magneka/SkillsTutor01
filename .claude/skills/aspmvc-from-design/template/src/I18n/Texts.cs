using System.Globalization;
using System.Text.RegularExpressions;
using DesignSystem.Config;

namespace DesignSystem.I18n;

/// <summary>
/// Translator for the current request language (i18next rules): <c>ns:key</c>, <c>{{x}}</c> interpolation,
/// <c>_one</c>/<c>_other</c> plurals from <c>count</c>, fallback current language → nb → en, and the key itself when missing.
/// </summary>
public sealed partial class Texts
{
    private readonly TextCatalog _catalog;
    private readonly string _ns;

    public string Language { get; }
    public CultureInfo Culture { get; }

    public Texts(TextCatalog catalog, string language, string ns = "common")
    {
        _catalog = catalog;
        _ns = ns;
        Language = I18nInfo.Locales.ContainsKey(language) ? language : "nb";
        Culture = CultureInfo.GetCultureInfo(I18nInfo.Locales[Language]);
    }

    /// <summary>Used by DI: the language is the request culture set by the localization middleware (cookie "ds-lang").</summary>
    public static Texts ForRequest(TextCatalog catalog, DesignConfig config) =>
        new(catalog, LanguageOf(CultureInfo.CurrentUICulture, config.I18n.DefaultLanguage));

    public static string LanguageOf(CultureInfo c, string fallback) =>
        I18nInfo.Locales.FirstOrDefault(kv => kv.Value.Equals(c.Name, StringComparison.OrdinalIgnoreCase)).Key
        ?? (I18nInfo.Locales.ContainsKey(c.TwoLetterISOLanguageName) ? c.TwoLetterISOLanguageName : fallback);

    /// <summary>A translator whose default namespace is a page's (falls back to "common").</summary>
    public Texts Page(string ns) => new(_catalog, Language, ns);

    public string this[string key] => T(key);

    [GeneratedRegex(@"\{\{\s*(\w+)\s*\}\}")] private static partial Regex Interp();

    public string T(string key, object? args = null)
    {
        var values = ToDict(args);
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

    private static Dictionary<string, object?> ToDict(object? args) => args switch
    {
        null => [],
        IDictionary<string, object?> d => new(d),
        _ => args.GetType().GetProperties().ToDictionary(p => p.Name, p => p.GetValue(args)),
    };
}
