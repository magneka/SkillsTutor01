using DesignSystem.Components.Forms;
using DesignSystem.Stores.Forms;
using DesignSystem.Stores.Toasts;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Forms;

public partial class FormsPage
{
    [Inject] private FormStore Forms { get; set; } = default!;
    [Inject] private ToastStore Toasts { get; set; } = default!;

    protected override string Namespace => "forms";

    private FormModel Form = default!;

    // stand-alone dual list demo (not part of the saved form): ordered columns with a locked first column
    private string[] _columns = ["id", "name", "role"];

    private IReadOnlyList<DualListOption> ColumnOptions =>
        [.. ProfileForm.Columns.Select(c => new DualListOption(c, T[$"col.{c}"], Locked: c == "id")), new DualListOption("salary", T["col.salary"], Disabled: true)];

    protected override void OnInitialized() => Form = new FormModel(Forms, ProfileForm.Definition);

    /// <summary>The translated error of a touched field.</summary>
    private string? Err(string field) => Form.Error(field, T);

    private void Submit()
    {
        if (Form.Submit()) Toasts.Success(T["common:form.saved"]);
    }

    private void Reset() { Form.Reset(); Toasts.Info(T["common:form.resetDone"]); }

    private void Cancel() { Form.Cancel(); Toasts.Info(T["common:form.cancelled"]); }
}
