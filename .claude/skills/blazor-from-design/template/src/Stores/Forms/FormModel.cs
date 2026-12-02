using DesignSystem.I18n;

namespace DesignSystem.Stores.Forms;

/// <summary>
/// One form on a page (the counterpart of React's useForm): values live in the <see cref="FormStore"/> while you type,
/// so a half-filled form is still there when you come back. Errors show for touched fields only;
/// <see cref="IsValid"/> drives the disabled state of the save button.
/// </summary>
public sealed class FormModel(FormStore store, FormDefinition form)
{
    private readonly HashSet<string> _touched = [];

    public FormDefinition Definition => form;

    /// <summary>Initial values overlaid with the draft.</summary>
    public FormValues Values
    {
        get
        {
            var v = new FormValues(form.Initial);
            if (store.Draft(form.Id) is { } d) foreach (var k in form.Fields) if (d.TryGetValue(k, out var x)) v[k] = x;
            return v;
        }
    }

    public Dictionary<string, ErrorMsg> Errors => form.Validate(Values);
    public bool IsValid => Errors.Count == 0;
    public IReadOnlyDictionary<string, ErrorMsg> VisibleErrors => Errors.Where(e => _touched.Contains(e.Key)).ToDictionary();
    public int VisibleErrorCount => VisibleErrors.Count;

    public string Get(string field) => Values.Get(field);
    public string[] All(string field) => Values.All(field);

    /// <summary>The translated error of a touched field, or null.</summary>
    public string? Error(string field, Texts t) => _touched.Contains(field) && Errors.TryGetValue(field, out var e) ? e.Text(t) : null;

    public void Set(string field, params string[] value)
    {
        store.UpdateDraft(form.Id, Values.With(field, value));
        _touched.Add(field);
    }

    public void Touch(string field) => _touched.Add(field);
    public void TouchAll() { foreach (var f in form.Fields) _touched.Add(f); }

    /// <summary>Saves when valid (returns true); otherwise shows every error.</summary>
    public bool Submit()
    {
        if (!IsValid) { TouchAll(); return false; }
        store.Save(form.Id, Values);
        _touched.Clear();
        return true;
    }

    public void Reset() { store.ResetDraft(form.Id); _touched.Clear(); }
    public void Cancel() { store.DiscardDraft(form.Id); _touched.Clear(); }
}
