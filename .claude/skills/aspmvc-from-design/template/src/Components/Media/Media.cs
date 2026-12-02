using DesignSystem.Components.Icon;
using DesignSystem.Theme;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Media;

/// <summary>On-brand placeholder images as self-contained SVG data URIs, coloured with the theme tokens.</summary>
public static class Art
{
    public static string Image(ThemeVars theme, int i, int w = 800, int h = 600)
    {
        var c = new[] { "--primary", "--secondary", "--accent", "--extra1", "--extra2", "--primary-300", "--accent-300" }.Select(n => theme[n] is { Length: > 0 } v ? v : "#888888").ToArray();
        string a = c[i % 5], b = c[(i + 2) % 7], d = c[(i + 4) % 7];
        var svg = $"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 {w} {h}\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"{a}\"/><stop offset=\"1\" stop-color=\"{b}\"/></linearGradient></defs>" +
            $"<rect width=\"{w}\" height=\"{h}\" fill=\"url(#g)\"/><circle cx=\"{N(w * (0.2 + i % 3 * 0.25))}\" cy=\"{N(h * 0.32)}\" r=\"{N(h * 0.14)}\" fill=\"{d}\" opacity=\".9\"/>" +
            $"<path d=\"M0 {h} L{N(w * 0.3)} {N(h * (0.45 + i % 2 * 0.1))} L{N(w * 0.55)} {N(h * 0.75)} L{N(w * 0.75)} {N(h * 0.5)} L{w} {N(h * 0.8)} V{h}Z\" fill=\"{c[1]}\" opacity=\".55\"/>" +
            $"<path d=\"M0 {h} L{N(w * 0.25)} {N(h * 0.7)} L{N(w * 0.6)} {N(h * 0.9)} L{w} {N(h * 0.65)} V{h}Z\" fill=\"{c[1]}\" opacity=\".8\"/></svg>";
        return "data:image/svg+xml," + Uri.EscapeDataString(svg);
    }
}

/// <summary>
/// Image with caption, hover zoom, click-to-open (lightbox) and a context menu (right click, ContextMenu key or Shift+F10):
/// <c>&lt;ds-media-card src="…" title="…" caption="…" ratio="16/9" variant="framed" /&gt;</c>. media.js wires it to the page's lightbox and menu.
/// </summary>
[HtmlTargetElement("ds-media-card", TagStructure = TagStructure.WithoutEndTag)]
public sealed class MediaCardTagHelper : TagHelper
{
    public string Src { get; set; } = "";
    public string? Alt { get; set; }
    public string Title { get; set; } = "";
    public string? Caption { get; set; }
    /// <summary>CSS aspect ratio, e.g. "16/9", "4/5", "1"</summary>
    public string? Ratio { get; set; }
    /// <summary>default | framed | overlay | rounded</summary>
    public string Variant { get; set; } = "default";
    public string OpenLabel { get; set; } = "Open image";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "figure";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("media-card", Variant != "default" ? $"media-{Variant}" : null);
        output.Set("style", string.IsNullOrEmpty(Ratio) ? null : $"--ar:{Ratio}");
        output.Set("data-media", true);
        output.Content.SetHtmlContent(
            $"<button type=\"button\" class=\"media-frame\" aria-label=\"{E($"{OpenLabel}: {Title}")}\"><img src=\"{E(Src)}\" alt=\"{E(string.IsNullOrEmpty(Alt) ? Title : Alt)}\"></button>" +
            $"<figcaption><b>{E(Title)}</b>{E(Caption)}</figcaption>");
    }
}

/// <summary><c>&lt;ds-lightbox previous="…" next="…" close="…" viewer="…" /&gt;</c>: one per page, shows the page's media cards.</summary>
[HtmlTargetElement("ds-lightbox", TagStructure = TagStructure.WithoutEndTag)]
public sealed class LightboxTagHelper : TagHelper
{
    public string Previous { get; set; } = "Previous image";
    public string Next { get; set; } = "Next image";
    public string Close { get; set; } = "Close";
    public string Viewer { get; set; } = "Image viewer";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "dialog";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("modal", "lightbox");
        output.Set("aria-label", Viewer);
        output.Set("data-lightbox", true);
        output.Content.SetHtmlContent(
            "<img src=\"data:,\" alt=\"\"><p></p>" +
            $"<button type=\"button\" class=\"lb-btn lb-prev\" data-lb=\"-1\" aria-label=\"{E(Previous)}\">{Icons.Svg("arrow", style: "transform:rotate(180deg)")}</button>" +
            $"<button type=\"button\" class=\"lb-btn lb-next\" data-lb=\"1\" aria-label=\"{E(Next)}\">{Icons.Svg("arrow")}</button>" +
            $"<button type=\"button\" class=\"lb-btn lb-close\" data-lb=\"close\" aria-label=\"{E(Close)}\">{Icons.Svg("x")}</button>");
    }
}

public sealed record MenuItem(string Id, string Label, string? Icon = null);

/// <summary>
/// <c>&lt;ds-context-menu items="@items" label="Image menu" /&gt;</c>: positioned menu with arrow-key navigation; closes on Escape or outside click.
/// Selecting an item dispatches a "ds:menu" event with the item id on the element the menu was opened for.
/// </summary>
[HtmlTargetElement("ds-context-menu", TagStructure = TagStructure.WithoutEndTag)]
public sealed class ContextMenuTagHelper : TagHelper
{
    public IEnumerable<MenuItem> Items { get; set; } = [];
    public string Label { get; set; } = "Image menu";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "ul";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("ctx-menu");
        output.Set("role", "menu");
        output.Set("aria-label", Label);
        output.Set("hidden", true);
        output.Set("data-context-menu", true);
        output.Content.SetHtmlContent(string.Concat(Items.Select(i =>
            $"<li role=\"none\"><button type=\"button\" role=\"menuitem\" data-menu-item=\"{E(i.Id)}\">{Icons.Svg(i.Icon)}{E(i.Label)}</button></li>")));
    }
}
