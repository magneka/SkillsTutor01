using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Typography;

/// <summary><c>&lt;ds-font-specimen family="Inter" role="Body · Headings" weights="@w" /&gt;</c>: a font in every weight, with italics.</summary>
[HtmlTargetElement("ds-font-specimen", TagStructure = TagStructure.WithoutEndTag)]
public sealed class FontSpecimenTagHelper : TagHelper
{
    public static readonly IReadOnlyDictionary<int, string> Names = new Dictionary<int, string>
    {
        [100] = "Thin", [200] = "ExtraLight", [300] = "Light", [400] = "Regular", [500] = "Medium", [600] = "SemiBold", [700] = "Bold", [800] = "ExtraBold", [900] = "Black",
    };

    public string Family { get; set; } = "";
    public string Role { get; set; } = "";
    public IEnumerable<int> Weights { get; set; } = [400, 700];
    public bool Italic { get; set; } = true;
    public string Sample { get; set; } = "The quick brown fox jumps over the lazy dog";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var ff = E($"'{Family.Replace("'", "")}'");
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("font-card");
        var rows = Weights.Select(w =>
            $"<div style=\"font-family:{ff};font-weight:{w}\"><small>{w} {Names.GetValueOrDefault(w)}</small><span>{E(Sample)}</span></div>" +
            (Italic ? $"<div style=\"font-family:{ff};font-weight:{w};font-style:italic\"><small>{w} Italic</small><span>{E(Sample)}</span></div>" : ""));
        output.Content.SetHtmlContent($"<h3 class=\"mt-0\">{E(Family)}</h3><p class=\"font-role\">{E(Role)}</p><div class=\"specimen\" style=\"font-family:{ff}\">Aa Gg 123</div><div class=\"weights\">{string.Concat(rows)}</div>");
    }
}
