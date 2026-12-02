using DesignSystem.Stores.Forms;
using DesignSystem.Stores.Toasts;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Modals;

public partial class ModalsPage
{
    [Inject] private FormStore Forms { get; set; } = default!;
    [Inject] private ToastStore Toasts { get; set; } = default!;

    protected override string Namespace => "modals";

    /// <summary>okcancel | confirm | alert | form, or null when no dialog is open.</summary>
    private string? _open;
    private FormModel Form = default!;

    protected override void OnInitialized() => Form = new FormModel(Forms, InviteForm.Definition);

    private string? Err(string field) => Form.Error(field, T);

    private void Close(string result) { _open = null; Toasts.Info(T.T("closed", ("r", result))); }

    private void Submit()
    {
        if (!Form.Submit()) return;
        _open = null;
        Toasts.Success(T["common:form.saved"]);
    }

    private void CancelForm() { Form.Cancel(); _open = null; Toasts.Info(T["common:form.cancelled"]); }
}
