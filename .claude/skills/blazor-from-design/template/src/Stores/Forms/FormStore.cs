using DesignSystem.I18n;

namespace DesignSystem.Stores.Forms;

/// <summary>Form values: every field is a list of strings (single fields have one item, checkbox groups and lists several).</summary>
public sealed class FormValues : Dictionary<string, string[]>
{
    public FormValues() { }
    public FormValues(IDictionary<string, string[]> d) : base(d) { }

    public string Get(string key) => TryGetValue(key, out var v) && v.Length > 0 ? v[0] : "";
    public string[] All(string key) => TryGetValue(key, out var v) ? v : [];
    public bool Has(string key, string value) => All(key).Contains(value);
    public FormValues With(string key, params string[] value) => new(this) { [key] = value };
}

/// <summary>An error is an i18n key in the common namespace (form.*) plus its parameters, e.g. <c>new("form.minLength", ("n", 2))</c>.</summary>
public sealed record ErrorMsg(string Key, params (string Name, object? Value)[] Args)
{
    public string Text(Texts t) => t.T($"common:{Key}", Args);
}

/// <summary>A form: id (store key), initial values (= its fields) and the validator (returns an error per invalid field).</summary>
public sealed record FormDefinition(string Id, FormValues Initial, Func<FormValues, Dictionary<string, ErrorMsg>> Validate)
{
    public IEnumerable<string> Fields => Initial.Keys;
}

/// <summary>
/// Drafts and saved values per form id: what you type survives leaving the page and coming back.
/// Reset = back to the initial values, cancel = back to the last saved values.
/// </summary>
public sealed class FormStore : Store
{
    private readonly Dictionary<string, FormValues> _drafts = [];
    private readonly Dictionary<string, FormValues> _saved = [];

    public FormValues? Draft(string formId) => _drafts.GetValueOrDefault(formId);
    public FormValues? Saved(string formId) => _saved.GetValueOrDefault(formId);

    public void UpdateDraft(string formId, FormValues values) { _drafts[formId] = values; Notify(); }

    public void Save(string formId, FormValues values) { _saved[formId] = values; _drafts[formId] = values; Notify(); }

    /// <summary>Back to the initial values (reset button).</summary>
    public void ResetDraft(string formId) { _drafts.Remove(formId); Notify(); }

    /// <summary>Throw away unsaved typing, back to the last saved values (cancel button).</summary>
    public void DiscardDraft(string formId)
    {
        if (_saved.TryGetValue(formId, out var s)) _drafts[formId] = s; else _drafts.Remove(formId);
        Notify();
    }
}
