using DesignSystem.Components.Buttons;
using DesignSystem.Components.Icon;
using DesignSystem.I18n;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Modal;

/// <summary>
/// Native &lt;dialog&gt;: focus trap, Esc to close, focus returns to the opener (modal.js).
/// <c>&lt;ds-modal id="invite" title="…" size="lg" open&gt;body&lt;ds-slot name="footer"&gt;…&lt;/ds-slot&gt;&lt;/ds-modal&gt;</c>.
/// Open it with any <c>data-modal-open="invite"</c> button; buttons with <c>data-modal-close="result"</c> close it.
/// <c>open</c> shows it when the page loads (e.g. a form in a modal that came back with errors).
/// </summary>
[HtmlTargetElement("ds-modal")]
public sealed class ModalTagHelper(Texts t) : TagHelper
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    /// <summary>md | lg</summary>
    public string Size { get; set; } = "md";
    public bool Open { get; set; }
    /// <summary>Toast shown when the dialog closes, "{r}" = the result (ok, cancel, escape, …).</summary>
    public string? ClosedToast { get; set; }

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var slots = Slots.Begin(context);
        var body = (await output.GetChildContentAsync()).GetContent();
        output.TagName = "dialog";
        output.Classes("modal", Size == "lg" ? "modal-lg" : null);
        output.Set("id", Id);
        output.Set("aria-label", Title);
        output.Set("data-modal", true);
        output.Set("data-open-on-load", Open);
        output.Set("data-closed-toast", ClosedToast);
        var footer = slots.Get("footer");
        output.Content.SetHtmlContent(
            $"<div class=\"modal-header\"><h2>{E(Title)}</h2><button type=\"button\" class=\"btn btn-ghost btn-icon btn-sm\" data-modal-close=\"close\" aria-label=\"{E(t["common:actions.close"])}\">{Icons.Svg("x")}</button></div>" +
            $"<div class=\"modal-body\">{body}</div>" + (footer is null ? "" : $"<div class=\"modal-footer\">{footer}</div>"));
    }
}

/// <summary>
/// OK/Cancel, confirm and alert dialogs:
/// <c>&lt;ds-confirm-dialog id="del" kind="danger" icon="trash" title="…" message="…" confirm-label="Delete" confirm-result="delete" closed-toast="Closed: {r}" /&gt;</c>
/// </summary>
[HtmlTargetElement("ds-confirm-dialog", TagStructure = TagStructure.WithoutEndTag)]
public sealed class ConfirmDialogTagHelper(Texts t) : TagHelper
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string Message { get; set; } = "";
    /// <summary>primary | info | danger</summary>
    public string Kind { get; set; } = "primary";
    public string Icon { get; set; } = "info";
    public string? ConfirmLabel { get; set; }
    public string? CancelLabel { get; set; }
    public string ConfirmResult { get; set; } = "ok";
    /// <summary>Alert style: only one button.</summary>
    public bool Alert { get; set; }
    public string? ClosedToast { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var variant = Kind is "danger" or "info" ? Kind : "primary";
        output.TagName = "dialog";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("modal");
        output.Set("id", Id);
        output.Set("aria-label", Title);
        output.Set("data-modal", true);
        output.Set("data-closed-toast", ClosedToast);
        var footer = (Alert ? "" : $"<button type=\"button\" class=\"{ButtonTagHelper.ClassName(appearance: "outline")}\" data-modal-close=\"cancel\">{E(CancelLabel ?? t["common:actions.cancel"])}</button>") +
            $"<button type=\"button\" class=\"{ButtonTagHelper.ClassName(variant)}\" data-modal-close=\"{E(ConfirmResult)}\">{E(ConfirmLabel ?? t["common:actions.ok"])}</button>";
        output.Content.SetHtmlContent(
            $"<div class=\"modal-header\"><h2>{E(Title)}</h2><button type=\"button\" class=\"btn btn-ghost btn-icon btn-sm\" data-modal-close=\"{(Alert ? E(ConfirmResult) : "cancel")}\" aria-label=\"{E(t["common:actions.close"])}\">{Icons.Svg("x")}</button></div>" +
            $"<div class=\"modal-body\"><div class=\"modal-icon {E(Kind)}\">{Icons.Svg(Icon)}</div><p>{E(Message)}</p></div><div class=\"modal-footer\">{footer}</div>");
    }
}
