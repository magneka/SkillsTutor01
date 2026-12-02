using DesignSystem.I18n;
using DesignSystem.Stores.Forms;
using Microsoft.Extensions.Primitives;

namespace DesignSystem.Infrastructure;

/// <summary>Answer to forms.js: all current errors (translated) and whether the form is valid. forms.js shows only the touched ones.</summary>
public sealed record ValidationResult(bool Valid, Dictionary<string, string> Errors);

public static class LiveValidation
{
    /// <summary>Stores the posted values as the form's draft and validates them.</summary>
    public static ValidationResult Run(FormDefinition def, FormStore store, Texts text, IEnumerable<KeyValuePair<string, StringValues>> posted)
    {
        var v = def.Bind(posted);
        store.UpdateDraft(def, v);
        var state = FormState.Of(def, v, text);
        return new ValidationResult(state.IsValid, state.Errors);
    }
}
