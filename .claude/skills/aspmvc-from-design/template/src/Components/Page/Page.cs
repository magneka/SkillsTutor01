using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Page;

/// <summary>Page wrapper in the design system's showcase style: <c>&lt;ds-page title="…" intro="…"&gt;…&lt;/ds-page&gt;</c>.</summary>
[HtmlTargetElement("ds-page")]
public sealed class PageTagHelper : TagHelper
{
    public string Title { get; set; } = "";
    public string? Intro { get; set; }

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var body = (await output.GetChildContentAsync()).GetContent();
        output.TagName = "div";
        output.Classes("container-xl", "page");
        output.Content.SetHtmlContent($"<section class=\"ds-section\"><h1>{E(Title)}</h1>{(string.IsNullOrEmpty(Intro) ? "" : $"<p class=\"lead page-intro\">{E(Intro)}</p>")}{body}</section>");
    }
}

/// <summary>A demo block: <c>&lt;ds-demo title="…" row&gt;…&lt;/ds-demo&gt;</c> (row = items side by side).</summary>
[HtmlTargetElement("ds-demo")]
public sealed class DemoTagHelper : TagHelper
{
    public string? Title { get; set; }
    public bool Row { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.Classes("demo", Row ? "demo-row" : null, "mb-5");
        output.Set("style", "border-radius:var(--radius-lg)");
        if (Title is not null) output.PreElement.SetHtmlContent($"<h3>{E(Title)}</h3>");
    }
}
