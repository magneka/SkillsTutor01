using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Spinner;

/// <summary><c>&lt;ds-spinner size="lg" color="accent" variant="dots" label="Loading…" /&gt;</c></summary>
[HtmlTargetElement("ds-spinner", TagStructure = TagStructure.WithoutEndTag)]
public sealed class SpinnerTagHelper : TagHelper
{
    /// <summary>sm | md | lg</summary>
    public string Size { get; set; } = "md";
    /// <summary>primary | accent | secondary</summary>
    public string Color { get; set; } = "primary";
    /// <summary>ring | dots</summary>
    public string Variant { get; set; } = "ring";
    public string Label { get; set; } = "Loading";

    public static string Markup(string size = "md", string color = "primary", string variant = "ring", string label = "Loading") =>
        variant == "dots"
            ? $"<span class=\"dots\" role=\"status\" aria-label=\"{E(label)}\"><i></i><i></i><i></i></span>"
            : $"<span class=\"{Cx("spinner", size != "md" ? $"spinner-{size}" : null, color != "primary" ? $"spinner-{color}" : null)}\" role=\"status\" aria-label=\"{E(label)}\"></span>";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = null;
        output.Content.SetHtmlContent(Markup(Size, Color, Variant, Label));
    }
}

/// <summary>
/// Full-page overlay, rendered once in the layout. <c>DS.overlay.show(text)</c> / <c>DS.overlay.hide()</c> (spinner.js)
/// show it and make <c>#page</c> inert while visible.
/// </summary>
[HtmlTargetElement("ds-loading-overlay", TagStructure = TagStructure.WithoutEndTag)]
public sealed class LoadingOverlayTagHelper : TagHelper
{
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("overlay");
        output.Set("role", "alert");
        output.Set("aria-live", "assertive");
        output.Set("aria-hidden", "true");
        output.Set("data-overlay", true);
    }
}
