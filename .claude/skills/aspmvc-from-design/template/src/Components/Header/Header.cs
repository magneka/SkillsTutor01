using DesignSystem.Components.Icon;
using DesignSystem.Config;
using DesignSystem.I18n;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Header;

public static class Logo
{
    /// <summary>The brand logo (or a wordmark when the design system has none).</summary>
    public static string Markup(DesignConfig c, string pathBase = "", bool footer = false)
    {
        var file = footer ? c.Brand.LogoFooter ?? c.Brand.Logo : c.Brand.Logo;
        return file is null ? $"<span class=\"wordmark\">{E(c.Brand.Name)}</span>" : $"<img src=\"{E($"{pathBase}/{file}")}\" alt=\"{E(c.Brand.Name)}\">";
    }
}

/// <summary>
/// Sticky header in the site's own menu style: <c>&lt;ds-top-menu /&gt;</c>. Groups are dropdowns; the current page and its group get aria-current.
/// header.js opens dropdowns, the mobile menu (hamburger), closes on Escape/outside click and shows the search toast.
/// </summary>
[HtmlTargetElement("ds-top-menu", TagStructure = TagStructure.WithoutEndTag)]
public sealed class TopMenuTagHelper(DesignConfig config, Texts t) : TagHelper
{
    [ViewContext, HtmlAttributeNotBound] public ViewContext? ViewContext { get; set; }

    public IReadOnlyList<Navigation.NavEntry> Entries { get; set; } = Navigation.Nav;
    /// <summary>Defaults to the request path.</summary>
    public string? CurrentPath { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var req = ViewContext?.HttpContext.Request;
        var pb = req?.PathBase.Value ?? "";
        var path = CurrentPath ?? req?.Path.Value ?? "/";
        string Href(string p) => E(pb + p);
        string Cur(bool on) => on ? " aria-current=\"page\"" : "";

        var items = string.Concat(Entries.Select(e => e.IsGroup
            ? $"<li class=\"nav-item has-sub\"><button type=\"button\" class=\"nav-link\" aria-haspopup=\"true\" aria-expanded=\"false\"{Cur(e.Children!.Any(c => Navigation.IsCurrent(c.Path, path)))}>{E(t[$"common:menu.{e.Key}"])}{Icons.Svg("chevron")}</button>" +
              $"<ul class=\"sub-menu\">{string.Concat(e.Children!.Select(c => $"<li><a href=\"{Href(c.Path)}\"{Cur(Navigation.IsCurrent(c.Path, path))}>{E(t[$"common:menu.{c.Key}"])}</a></li>"))}</ul></li>"
            : $"<li class=\"nav-item\"><a class=\"nav-link\" href=\"{Href(e.Path!)}\"{Cur(Navigation.IsCurrent(e.Path!, path))}>{E(t[$"common:menu.{e.Key}"])}</a></li>"));

        var returnUrl = path + (req?.QueryString.Value ?? "");
        output.TagName = "header";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("site-header");
        output.Set("id", "top");
        output.Content.SetHtmlContent(
            $"<div class=\"container-xl header-inner\"><a class=\"brand\" href=\"{Href("/")}\" aria-label=\"{E($"{config.Brand.Name} – {t["common:app.home"]}")}\">{Logo.Markup(config, pb)}</a>" +
            $"<button type=\"button\" class=\"nav-toggle\" aria-expanded=\"false\" aria-controls=\"main-nav\" aria-label=\"{E(t["common:app.openMenu"])}\">{Icons.Svg("menu")}</button>" +
            $"<nav id=\"main-nav\" class=\"main-nav\" aria-label=\"{E(t["common:app.designSystem"])}\"><ul class=\"nav-list\">{items}</ul>" +
            LanguageSwitcherTagHelper.Markup(config, t, pb, returnUrl) +
            $"<form class=\"nav-search\" role=\"search\" data-search-toast=\"{E(t.T("common:app.searchToast", new { q = "{q}" }))}\"><input type=\"search\" name=\"q\" placeholder=\"{E(t["common:app.search"])}\" aria-label=\"{E(t["common:app.search"])}\">" +
            $"<button type=\"submit\" aria-label=\"{E(t["common:app.search"])}\">{Icons.Svg("search")}</button></form></nav></div>");
    }
}

/// <summary>
/// Language choice: a small POST form (works without JS; header.js submits it on change). The server stores it in the "ds-lang" cookie
/// and redirects back, so every text, number, date and sort order on the page follows.
/// </summary>
[HtmlTargetElement("ds-language-switcher", TagStructure = TagStructure.WithoutEndTag)]
public sealed class LanguageSwitcherTagHelper(DesignConfig config, Texts t) : TagHelper
{
    [ViewContext, HtmlAttributeNotBound] public ViewContext? ViewContext { get; set; }

    public static string Markup(DesignConfig config, Texts t, string pathBase, string returnUrl) =>
        $"<form class=\"lang-switch\" method=\"post\" action=\"{E(pathBase)}/language\" data-lang-switch><label>{Icons.Svg("globe")}" +
        $"<span class=\"sr-only\">{E(t["common:app.language"])}</span><select name=\"lang\">" +
        string.Concat(config.I18n.Languages.Select(l => $"<option value=\"{E(l)}\"{A("selected", l == t.Language)}>{E(t[$"common:lang.{l}"])}</option>")) +
        $"</select></label><input type=\"hidden\" name=\"returnUrl\" value=\"{E(returnUrl)}\"><noscript><button type=\"submit\" class=\"btn btn-sm\">OK</button></noscript></form>";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var req = ViewContext?.HttpContext.Request;
        output.TagName = null;
        output.Content.SetHtmlContent(Markup(config, t, req?.PathBase.Value ?? "", (req?.Path.Value ?? "/") + (req?.QueryString.Value ?? "")));
    }
}
