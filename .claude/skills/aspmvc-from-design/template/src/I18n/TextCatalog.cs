using System.Text.Json;

namespace DesignSystem.I18n;

/// <summary>
/// All texts, loaded once at startup from i18next-compatible JSON:
/// shared texts in <c>I18n/locales/{lang}.json</c> (namespace "common"),
/// page texts in <c>Features/&lt;Page&gt;/{lang}.json</c> (namespace = page folder in camelCase, e.g. HeaderFooter → headerFooter).
/// Nested keys are flattened with dots.
/// </summary>
public sealed class TextCatalog
{
    // lang → ns → key → text
    private readonly Dictionary<string, Dictionary<string, Dictionary<string, string>>> _texts = [];

    public IReadOnlyCollection<string> Namespaces => _texts.Values.SelectMany(n => n.Keys).ToHashSet();

    public static TextCatalog Load(string contentRoot)
    {
        var cat = new TextCatalog();
        foreach (var file in Directory.EnumerateFiles(Path.Combine(contentRoot, "I18n", "locales"), "*.json"))
            cat.Add(Path.GetFileNameWithoutExtension(file), "common", File.ReadAllText(file));
        var features = Path.Combine(contentRoot, "Features");
        if (Directory.Exists(features))
            foreach (var dir in Directory.EnumerateDirectories(features))
                foreach (var file in Directory.EnumerateFiles(dir, "*.json"))
                {
                    var name = Path.GetFileName(dir);
                    cat.Add(Path.GetFileNameWithoutExtension(file), char.ToLowerInvariant(name[0]) + name[1..], File.ReadAllText(file));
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
