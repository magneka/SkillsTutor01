using System.Text.Json;
using DesignSystem.I18n;
using Microsoft.Extensions.Primitives;

namespace DesignSystem.Stores.Forms;

/// <summary>Form values: every field is a list of strings (single fields have one item, checkbox groups and lists several).</summary>
public sealed class FormValues : Dictionary<string, string[]>
{
    public FormValues() { }
    public FormValues(IDictionary<string, string[]> d) : base(d) { }

    public string Get(string key) => TryGetValue(key, out var v) && v.Length > 0 ? v[0] : "";
    public string[] All(string key) => TryGetValue(key, out var v) ? v : [];
    public bool Has(string key, string value) => All(key).Contains(value);
    public FormValues With(string key, params string[] value) { var c = new FormValues(this) { [key] = value }; return c; }
}

/// <summary>An error is an i18n key in the common namespace (form.*) plus its parameters, e.g. ("form.minLength", { n = 2 }).</summary>
public sealed record ErrorMsg(string Key, object? Args = null)
{
    public string Text(Texts t) => t.T($"common:{Key}", Args);
}

/// <summary>A form: id (store key), field names, initial values and the validator (returns an error per invalid field).</summary>
public sealed record FormDefinition(string Id, FormValues Initial, Func<FormValues, Dictionary<string, ErrorMsg>> Validate)
{
    public IEnumerable<string> Fields => Initial.Keys;

    /// <summary>Reads the posted fields. Missing fields (unchecked boxes, empty lists) become empty.</summary>
    public FormValues Bind(IEnumerable<KeyValuePair<string, StringValues>> posted)
    {
        var p = posted.ToDictionary(kv => kv.Key, kv => kv.Value);
        var v = new FormValues();
        foreach (var f in Fields) v[f] = p.TryGetValue(f, out var sv) ? sv.Where(x => x is not null).Select(x => x!).ToArray() : [];
        return v;
    }
}

/// <summary>
/// Drafts and saved values per form, kept in the session: what you type survives leaving the page and coming back.
/// Reset = back to the initial values, cancel = back to the last saved values.
/// </summary>
public sealed class FormStore(IHttpContextAccessor http)
{
    private ISession Session => http.HttpContext?.Session ?? throw new InvalidOperationException("No session");

    private FormValues? Read(string key) =>
        Session.GetString(key) is { } json ? new FormValues(JsonSerializer.Deserialize<Dictionary<string, string[]>>(json)!) : null;

    private void Write(string key, FormValues v) => Session.SetString(key, JsonSerializer.Serialize<Dictionary<string, string[]>>(v));

    public FormValues Values(FormDefinition f)
    {
        var v = new FormValues(f.Initial);
        if (Read($"draft:{f.Id}") is { } d) foreach (var k in f.Fields) if (d.TryGetValue(k, out var x)) v[k] = x;
        return v;
    }

    public FormValues? Saved(FormDefinition f) => Read($"saved:{f.Id}");

    public void UpdateDraft(FormDefinition f, FormValues v) => Write($"draft:{f.Id}", v);

    public void Save(FormDefinition f, FormValues v) { Write($"saved:{f.Id}", v); Write($"draft:{f.Id}", v); }

    public void Reset(FormDefinition f) => Session.Remove($"draft:{f.Id}");

    public void Discard(FormDefinition f)
    {
        if (Saved(f) is { } s) Write($"draft:{f.Id}", s); else Session.Remove($"draft:{f.Id}");
    }
}

/// <summary>What a form view needs: values, translated errors (all, and the visible ones) and whether Save is enabled.</summary>
public sealed record FormState(FormValues Values, Dictionary<string, string> Errors, IReadOnlySet<string> Touched)
{
    public bool IsValid => Errors.Count == 0;
    public string? Error(string field) => Touched.Contains(field) && Errors.TryGetValue(field, out var e) ? e : null;
    public int VisibleErrorCount => Errors.Keys.Count(Touched.Contains);

    public static FormState Of(FormDefinition f, FormValues v, Texts t, IEnumerable<string>? touched = null) =>
        new(v, f.Validate(v).ToDictionary(kv => kv.Key, kv => kv.Value.Text(t)), (touched ?? []).ToHashSet());

    /// <summary>After a failed submit every error shows.</summary>
    public FormState TouchAll() => this with { Touched = Values.Keys.ToHashSet() };
}
