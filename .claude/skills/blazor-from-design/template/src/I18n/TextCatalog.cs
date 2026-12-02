using System.Text.Json;

namespace DesignSystem.I18n;

/// <summary>
/// All texts, compiled into the app from i18next-compatible JSON:
/// shared texts in <c>I18n/locales/{lang}.json</c> (namespace "common"),
/// page texts in <c>Pages/&lt;Page&gt;/{lang}.json</c> (namespace = page folder in camelCase, e.g. HeaderFooter → headerFooter).
/// Nested keys are flattened with dots.
/// </summary>
public sealed class TextCatalog
{
    // lang → ns → key → text
    private readonly Dictionary<string, Dictionary<string, Dictionary<string, string>>> _texts = [];

    private static readonly Lazy<TextCatalog> Embedded = new(LoadEmbedded);

    /// <summary>The texts compiled into the app.</summary>
    public static TextCatalog Default => Embedded.Value;

    public IReadOnlyCollection<string> Languages => _texts.Keys;
    public IReadOnlyCollection<string> Namespaces => _texts.Values.SelectMany(n => n.Keys).ToHashSet();

    private static TextCatalog LoadEmbedded()
    {
        var cat = new TextCatalog();
        var asm = typeof(TextCatalog).Assembly;
        foreach (var name in asm.GetManifestResourceNames().Where(n => n.StartsWith("i18n/", StringComparison.Ordinal)))
        {
            // i18n/common/nb.json or i18n/pages/HeaderFooter/nb.json (\ on Windows builds)
            var parts = name.Replace('\\', '/').Split('/');
            var lang = Path.GetFileNameWithoutExtension(parts[^1]);
            var ns = parts[1] == "common" ? "common" : char.ToLowerInvariant(parts[2][0]) + parts[2][1..];
            using var s = asm.GetManifestResourceStream(name)!;
            using var r = new StreamReader(s);
            cat.Add(lang, ns, r.ReadToEnd());
        }
        return cat;
    }

    public void Add(string lang, string ns, string json)
    {
        if (!_texts.TryGetValue(lang, out var nss)) _texts[lang] = nss = [];
        if (!nss.TryGetValue(ns, out var keys)) nss[ns] = keys = [];
        using var doc = JsonDocument.Parse(json);
        Flatten(doc.RootElement, "", keys);
    }

    private static void Flatten(JsonElement e, string prefix, Dictionary<string, string> into)
    {
        if (e.ValueKind == JsonValueKind.Object)
            foreach (var p in e.EnumerateObject()) Flatten(p.Value, prefix.Length == 0 ? p.Name : $"{prefix}.{p.Name}", into);
        else into[prefix] = e.ValueKind == JsonValueKind.String ? e.GetString()! : e.ToString();
    }

    public string? Find(string lang, string ns, string key) =>
        _texts.TryGetValue(lang, out var nss) && nss.TryGetValue(ns, out var keys) && keys.TryGetValue(key, out var v) ? v : null;

    public IReadOnlyDictionary<string, string> Keys(string lang, string ns) =>
        _texts.TryGetValue(lang, out var nss) && nss.TryGetValue(ns, out var keys) ? keys : new Dictionary<string, string>();
}
