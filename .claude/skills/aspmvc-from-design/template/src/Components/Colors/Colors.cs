using DesignSystem.Config;
using DesignSystem.Theme;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Colors;

/// <summary><c>&lt;ds-swatch token="primary" label="Primary" /&gt;</c>: chip + the token's current value (from design.config.json).</summary>
[HtmlTargetElement("ds-swatch", TagStructure = TagStructure.WithoutEndTag)]
public sealed class SwatchTagHelper(ThemeVars theme) : TagHelper
{
    public string Token { get; set; } = "";
    public string Label { get; set; } = "";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("swatch");
        var value = theme[$"--{Token}"].ToUpperInvariant();
        output.Content.SetHtmlContent(
            $"<div class=\"swatch-chip\" style=\"background:var(--{E(Token)});color:var(--{E(Token)}-fg, inherit)\">Aa</div>" +
            $"<div class=\"swatch-meta\"><b>{E(Label)}</b><code>--{E(Token)}</code><br><code>{E(value)}</code></div>");
    }
}

/// <summary><c>&lt;ds-scale-strip name="primary" /&gt;</c>: the 50–900 shades.</summary>
[HtmlTargetElement("ds-scale-strip", TagStructure = TagStructure.WithoutEndTag)]
public sealed class ScaleStripTagHelper : TagHelper
{
    public string Name { get; set; } = "primary";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("scale-strip");
        output.Set("role", "img");
        output.Set("aria-label", $"{Name} 50–900");
        output.Content.SetHtmlContent(string.Concat(Color.Steps.Select(s =>
            $"<span style=\"background:var(--{E(Name)}-{s});color:{(s < 500 ? $"var(--{E(Name)}-900)" : "#fff")}\">{s}</span>")));
    }
}

/// <summary><c>&lt;ds-surface-swatch surface="@s" label="…" /&gt;</c>: one of the site's own surfaces (.surface-N).</summary>
[HtmlTargetElement("ds-surface-swatch", TagStructure = TagStructure.WithoutEndTag)]
public sealed class SurfaceSwatchTagHelper : TagHelper
{
    public SurfaceInfo Surface { get; set; } = new();
    public string? Label { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("surface-swatch", Surface.ClassName);
        output.Content.SetHtmlContent($"<b>{E(Label ?? Surface.Label ?? Surface.Kind)}</b><span><code>.{E(Surface.ClassName)}</code> · {E(Surface.Kind)}<br><code>{E(Surface.Bg)} / {E(Surface.Fg)}</code></span>");
    }
}
