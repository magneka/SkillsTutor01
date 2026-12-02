using DesignSystem.Components.Header;
using DesignSystem.Config;
using DesignSystem.I18n;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Footer;

/// <summary><c>&lt;ds-footer /&gt;</c>: footer with the site's own menu labels as link columns.</summary>
[HtmlTargetElement("ds-footer", TagStructure = TagStructure.WithoutEndTag)]
public sealed class FooterTagHelper(DesignConfig config, Texts t) : TagHelper
{
    [ViewContext, HtmlAttributeNotBound] public ViewContext? ViewContext { get; set; }

    /// <summary>Defaults to the current year.</summary>
    public int? Year { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var pb = ViewContext?.HttpContext.Request.PathBase.Value ?? "";
        var groups = config.Nav.Where(n => n.Children is { Count: > 0 }).Take(3).ToList();
        var cols = groups.Count > 0 ? groups : [new NavItem { Label = config.Brand.Name, Children = config.Nav.Select(n => n.Label).ToList() }];
        var host = Uri.TryCreate(config.Brand.Source ?? "", UriKind.Absolute, out var u) ? u.Host : null;
        var colHtml = string.Concat(cols.Select(g =>
            $"<div class=\"col-6 col-md-4 col-lg-{(groups.Count == 3 ? 2 : 4)}\"><h3>{E(g.Label)}</h3><ul>{string.Concat((g.Children ?? []).Take(6).Select(c => $"<li><a href=\"{E(pb)}/\">{E(c)}</a></li>"))}</ul></div>"));
        output.TagName = "footer";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("site-footer");
        output.Content.SetHtmlContent(
            "<div class=\"container-xl\"><div class=\"row g-4\"><div class=\"col-12 col-lg-4\">" +
            $"<a class=\"{Cx("brand", config.Brand.FooterLogoOnDark ? "logo-on-dark" : null)}\" href=\"{E(pb)}/\">{Logo.Markup(config, pb, footer: true)}</a><p class=\"mt-3\">{E(config.Brand.Tagline)}</p></div>" +
            colHtml +
            $"<div class=\"col-12 col-md-4 col-lg-2\"><h3>{E(t["common:app.contact"])}</h3><ul><li><a href=\"mailto:hello@example.com\">hello@example.com</a></li></ul></div></div>" +
            $"<div class=\"footer-bottom\"><span>{E(t.T("common:app.copyright", new { year = Year ?? DateTime.Now.Year, name = config.Brand.Name }))}</span>" +
            $"<span>{E(host is null ? t["common:app.original"] : t.T("common:app.derived", new { host }))}</span></div></div>");
    }
}
