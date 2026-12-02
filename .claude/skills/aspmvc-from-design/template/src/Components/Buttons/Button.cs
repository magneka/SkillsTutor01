using DesignSystem.Components.Icon;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DesignSystem.Components.Buttons;

/// <summary>
/// <c>&lt;ds-button variant="danger" appearance="outline" size="sm" icon="trash" icon-only aria-label="Delete" tooltip="Delete" /&gt;</c>.
/// With <c>href</c> it renders a link that looks like a button. Other attributes (disabled, aria-*, data-*, form*) pass through.
/// </summary>
[HtmlTargetElement("ds-button")]
public sealed class ButtonTagHelper : TagHelper
{
    public static readonly string[] Variants = ["primary", "secondary", "accent", "success", "warning", "danger", "info"];

    /// <summary>primary | secondary | accent | success | warning | danger | info</summary>
    public string Variant { get; set; } = "primary";
    /// <summary>solid | outline | ghost | link</summary>
    public string Appearance { get; set; } = "solid";
    /// <summary>sm | md | lg</summary>
    public string Size { get; set; } = "md";
    public string? Icon { get; set; }
    public string? IconRight { get; set; }
    /// <summary>Icon-only button: give it an aria-label.</summary>
    public bool IconOnly { get; set; }
    public bool Loading { get; set; }
    public bool Block { get; set; }
    /// <summary>Hover message.</summary>
    public string? Tooltip { get; set; }
    public string Type { get; set; } = "button";
    public string? Href { get; set; }
    public bool Disabled { get; set; }

    public static string ClassName(string variant = "primary", string appearance = "solid", string size = "md", bool iconOnly = false, bool block = false, bool loading = false) =>
        Html.Cx("btn", variant != "primary" ? $"btn-{variant}" : null, appearance != "solid" ? $"btn-{appearance}" : null, size != "md" ? $"btn-{size}" : null,
            iconOnly ? "btn-icon" : null, block ? "btn-block" : null, loading ? "is-loading" : null);

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var child = (await output.GetChildContentAsync()).GetContent();
        output.TagName = Href is null ? "button" : "a";
        output.TagMode = TagMode.StartTagAndEndTag;
        if (Href is null) output.Set("type", Type); else output.Set("href", Href);
        output.Classes(ClassName(Variant, Appearance, Size, IconOnly, Block, Loading));
        output.Set("data-tip", Tooltip);
        output.Set("aria-busy", Loading ? "true" : null);
        output.Set("disabled", Disabled && Href is null);
        output.Set("aria-disabled", Disabled && Href is not null ? "true" : null);
        output.Content.SetHtmlContent(Icons.Svg(Icon) + child + Icons.Svg(IconRight));
    }
}

/// <summary><c>&lt;ds-button-group label="View"&gt;…buttons…&lt;/ds-button-group&gt;</c>. Add <c>data-toggle</c> to make it a single-choice toggle (aria-pressed).</summary>
[HtmlTargetElement("ds-button-group")]
public sealed class ButtonGroupTagHelper : TagHelper
{
    public string Label { get; set; } = "";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.Classes("btn-group");
        output.Set("role", "group");
        output.Set("aria-label", Label);
    }
}
