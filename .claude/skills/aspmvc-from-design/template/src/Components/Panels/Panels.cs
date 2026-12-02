using DesignSystem.Components.Icon;
using DesignSystem.I18n;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Panels;

/// <summary>
/// <c>&lt;ds-panel variant="primary" title="…" icon="user" footer="…"&gt;body&lt;/ds-panel&gt;</c>.
/// Rich footers: <c>&lt;ds-slot name="footer"&gt;…&lt;/ds-slot&gt;</c>. <c>surface="2"</c> uses the site's own .surface-2.
/// </summary>
[HtmlTargetElement("ds-panel")]
public sealed class PanelTagHelper : TagHelper
{
    public static readonly string[] Variants = ["default", "primary", "secondary", "accent", "extra", "soft", "soft-accent", "edge", "dashed", "dark", "thick"];

    public string Variant { get; set; } = "default";
    public int? Surface { get; set; }
    public string? Title { get; set; }
    public string? Icon { get; set; }
    public string? Footer { get; set; }

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var slots = Slots.Begin(context);
        var body = (await output.GetChildContentAsync()).GetContent();
        var footer = slots.Get("footer") ?? (string.IsNullOrEmpty(Footer) ? null : E(Footer));
        output.TagName = "section";
        output.Classes("panel", Variant != "default" ? $"panel-{Variant}" : null, Surface is null ? null : $"surface-{Surface}");
        output.Content.SetHtmlContent(
            (string.IsNullOrEmpty(Title) ? "" : $"<div class=\"panel-header\">{Icons.Svg(Icon)}{E(Title)}</div>") +
            $"<div class=\"panel-body\">{body}</div>" +
            (footer is null ? "" : $"<div class=\"panel-footer\">{footer}</div>"));
    }
}

/// <summary><c>&lt;ds-alert type="danger" title="Error" dismissible&gt;text&lt;/ds-alert&gt;</c></summary>
[HtmlTargetElement("ds-alert")]
public sealed class AlertTagHelper(Texts t) : TagHelper
{
    public static readonly IReadOnlyDictionary<string, string> IconFor = new Dictionary<string, string>
    {
        ["info"] = "info", ["success"] = "check", ["warning"] = "alert", ["danger"] = "alert", ["primary"] = "bell",
    };

    /// <summary>info | success | warning | danger | primary</summary>
    public string Type { get; set; } = "info";
    public string? Title { get; set; }
    public bool Dismissible { get; set; }

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var body = (await output.GetChildContentAsync()).GetContent();
        output.TagName = "div";
        output.Classes("alert", $"alert-{Type}");
        output.Set("role", Type == "danger" ? "alert" : "status");
        output.Content.SetHtmlContent(
            Icons.Svg(IconFor.GetValueOrDefault(Type, "info")) +
            $"<div>{(string.IsNullOrEmpty(Title) ? "" : $"<span class=\"alert-title\">{E(Title)}</span>")}{(string.IsNullOrWhiteSpace(body) ? "" : $"<p>{body}</p>")}</div>" +
            (Dismissible ? $"<button type=\"button\" class=\"alert-close\" data-dismiss=\"alert\" aria-label=\"{E(t["common:actions.dismiss"])}\">{Icons.Svg("x")}</button>" : ""));
    }
}

/// <summary>
/// <c>&lt;ds-jumbotron variant="soft" full eyebrow="…" title="…"&gt;text&lt;ds-slot name="actions"&gt;buttons&lt;/ds-slot&gt;&lt;/ds-jumbotron&gt;</c>
/// </summary>
[HtmlTargetElement("ds-jumbotron")]
public sealed class JumbotronTagHelper : TagHelper
{
    /// <summary>primary | secondary | accent | soft | outline | gradient</summary>
    public string Variant { get; set; } = "primary";
    /// <summary>sm | md</summary>
    public string Size { get; set; } = "md";
    /// <summary>Full page width (the hero), with an h1.</summary>
    public bool Full { get; set; }
    public int? Surface { get; set; }
    public string Title { get; set; } = "";
    public string? Eyebrow { get; set; }

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var slots = Slots.Begin(context);
        var text = (await output.GetChildContentAsync()).GetContent();
        var actions = slots.Get("actions");
        output.TagName = "section";
        output.Classes("jumbotron", Variant != "primary" ? $"jumbotron-{Variant}" : null, Size == "sm" ? "jumbotron-sm" : null, Full ? "jumbotron-full" : null, Surface is null ? null : $"surface-{Surface}");
        var body = (string.IsNullOrEmpty(Eyebrow) ? "" : $"<p class=\"eyebrow\">{E(Eyebrow)}</p>") +
            (Full ? $"<h1>{E(Title)}</h1>" : $"<h2>{E(Title)}</h2>") +
            (string.IsNullOrWhiteSpace(text) ? "" : $"<p>{text.Trim()}</p>") +
            (actions is null ? "" : $"<div class=\"demo-row mt-4\">{actions}</div>");
        output.Content.SetHtmlContent(Full ? $"<div class=\"container-xl\">{body}</div>" : body);
    }
}

/// <summary>A toast in the design system's own .toast style. Server toasts come from TempData (see <c>Toasts</c>), client ones from <c>DS.toast()</c>.</summary>
public sealed record ToastItem(string Type, string Text);

/// <summary><c>&lt;ds-toaster items="@toasts" /&gt;</c>: the toast stack (bottom right).</summary>
[HtmlTargetElement("ds-toaster", TagStructure = TagStructure.WithoutEndTag)]
public sealed class ToasterTagHelper(Texts t) : TagHelper
{
    public IEnumerable<ToastItem> Items { get; set; } = [];

    public static string Toast(ToastItem item, string closeLabel) =>
        $"<div class=\"{Cx("toast", item.Type != "info" ? $"toast-{item.Type}" : null)}\" data-toast-auto>" +
        Icons.Svg(item.Type == "danger" ? "alert" : item.Type == "success" ? "check" : "bell") +
        $"<div style=\"flex:1\">{E(item.Text)}</div><button type=\"button\" class=\"alert-close\" data-dismiss=\"toast\" aria-label=\"{E(closeLabel)}\">{Icons.Svg("x")}</button></div>";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("toast-stack");
        output.Set("role", "status");
        output.Set("aria-live", "polite");
        output.Set("data-close-label", t["common:actions.close"]);
        output.Content.SetHtmlContent(string.Concat(Items.Select(i => Toast(i, t["common:actions.close"]))));
    }
}
