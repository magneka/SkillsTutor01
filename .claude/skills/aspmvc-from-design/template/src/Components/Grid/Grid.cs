using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DesignSystem.Components.Grid;

/// <summary><c>&lt;ds-container fluid&gt;</c> → .container-xl or .container-fluid</summary>
[HtmlTargetElement("ds-container")]
public sealed class ContainerTagHelper : TagHelper
{
    public bool Fluid { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.Classes(Fluid ? "container-fluid" : "container-xl");
    }
}

/// <summary><c>&lt;ds-row g="4" gx="5" gy="2"&gt;</c></summary>
[HtmlTargetElement("ds-row")]
public sealed class RowTagHelper : TagHelper
{
    public int? G { get; set; }
    public int? Gx { get; set; }
    public int? Gy { get; set; }

    public static string ClassName(int? g = null, int? gx = null, int? gy = null) =>
        Html.Cx("row", g is null ? null : $"g-{g}", gx is null ? null : $"gx-{gx}", gy is null ? null : $"gy-{gy}");

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.Classes(ClassName(G, Gx, Gy));
    }
}

/// <summary>
/// Bootstrap-compatible column: <c>&lt;ds-col xs="12" md="6" lg="4" offset-md="3"&gt;</c>.
/// A span is a number, "auto", or "true" (equal-width .col). No spans at all = .col. <c>spans</c> takes a dictionary from data.
/// </summary>
[HtmlTargetElement("ds-col")]
public sealed class ColTagHelper : TagHelper
{
    public static readonly string[] Breakpoints = ["xs", "sm", "md", "lg", "xl", "xxl"];

    public string? Xs { get; set; }
    public string? Sm { get; set; }
    public string? Md { get; set; }
    public string? Lg { get; set; }
    public string? Xl { get; set; }
    public string? Xxl { get; set; }
    public int? Offset { get; set; }
    public int? OffsetSm { get; set; }
    public int? OffsetMd { get; set; }
    public int? OffsetLg { get; set; }
    public int? OffsetXl { get; set; }
    public int? OffsetXxl { get; set; }
    public IReadOnlyDictionary<string, string>? Spans { get; set; }

    public static string ClassName(IReadOnlyDictionary<string, string?> spans, IReadOnlyDictionary<string, int?>? offsets = null)
    {
        var cls = new List<string>();
        foreach (var bp in Breakpoints)
        {
            if (!spans.TryGetValue(bp, out var v) || v is null) continue;
            var infix = bp == "xs" ? "" : $"-{bp}";
            cls.Add(v is "true" or "" ? $"col{infix}" : v == "auto" ? $"col{infix}-auto" : $"col{infix}-{v}");
        }
        foreach (var (bp, n) in offsets ?? new Dictionary<string, int?>())
            if (n is not null) cls.Add(bp == "xs" ? $"offset-{n}" : $"offset-{bp}-{n}");
        if (cls.Count == 0 || cls.All(c => c.StartsWith("offset"))) cls.Insert(0, "col");
        return string.Join(' ', cls);
    }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var spans = new Dictionary<string, string?> { ["xs"] = Xs, ["sm"] = Sm, ["md"] = Md, ["lg"] = Lg, ["xl"] = Xl, ["xxl"] = Xxl };
        if (Spans is not null) foreach (var (k, v) in Spans) spans[k] = v;
        var offsets = new Dictionary<string, int?> { ["xs"] = Offset, ["sm"] = OffsetSm, ["md"] = OffsetMd, ["lg"] = OffsetLg, ["xl"] = OffsetXl, ["xxl"] = OffsetXxl };
        output.TagName = "div";
        output.Classes(ClassName(spans, offsets));
    }
}
