using DesignSystem.Components.Icon;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Dashboard;

public sealed record Series(string Name, string Color, IReadOnlyList<double> Values);
public sealed record Part(string Name, double Value, string Color);

/// <summary><c>&lt;ds-kpi-card label="Users" value="1 284" delta="8,1 %" trend="up" icon="user" /&gt;</c></summary>
[HtmlTargetElement("ds-kpi-card", TagStructure = TagStructure.WithoutEndTag)]
public sealed class KpiCardTagHelper : TagHelper
{
    public string Label { get; set; } = "";
    public string Value { get; set; } = "";
    public string? Delta { get; set; }
    /// <summary>up | down</summary>
    public string Trend { get; set; } = "up";
    public string? Icon { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("kpi");
        output.Content.SetHtmlContent(
            $"<div class=\"kpi-label\">{E(Label)}{(string.IsNullOrEmpty(Icon) ? "" : $"<span class=\"icon-badge\">{Icons.Svg(Icon)}</span>")}</div><div class=\"kpi-value\">{E(Value)}</div>" +
            (string.IsNullOrEmpty(Delta) ? "" : $"<span class=\"kpi-delta {E(Trend)}\">{(Trend == "up" ? "▲" : "▼")} {E(Delta)}</span>"));
    }
}

/// <summary><c>&lt;ds-progress-bar value="72" label="72% used" color="var(--success)" /&gt;</c></summary>
[HtmlTargetElement("ds-progress-bar", TagStructure = TagStructure.WithoutEndTag)]
public sealed class ProgressBarTagHelper : TagHelper
{
    public int Value { get; set; }
    public string Label { get; set; } = "";
    public string? Color { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = null;
        output.Content.SetHtmlContent(
            $"<small>{E(Label)}</small><div class=\"progress\" role=\"progressbar\" aria-valuenow=\"{Value}\" aria-valuemin=\"0\" aria-valuemax=\"100\" aria-label=\"{E(Label)}\">" +
            $"<span style=\"width:{Value}%{(string.IsNullOrEmpty(Color) ? "" : $";background:{E(Color)}")}\"></span></div>");
    }
}

/// <summary>Grouped bar chart: <c>&lt;ds-bar-chart label="…" labels="@months" series="@series" /&gt;</c>. Colours are CSS values, e.g. "var(--primary)".</summary>
[HtmlTargetElement("ds-bar-chart", TagStructure = TagStructure.WithoutEndTag)]
public sealed class BarChartTagHelper : TagHelper
{
    public string Label { get; set; } = "";
    public IReadOnlyList<string> Labels { get; set; } = [];
    public IReadOnlyList<Series> Series { get; set; } = [];

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        const double W = 560, H = 220, P = 28;
        var max = Math.Max(100, Series.SelectMany(s => s.Values).DefaultIfEmpty(0).Max());
        double k = (H - 30) / max, bw = (W - P) / Math.Max(1, Labels.Count), gw = (bw - 8) / Math.Max(1, Series.Count);
        var grid = string.Concat(new[] { 0, 0.25, 0.5, 0.75, 1 }.Select(f =>
            $"<g><line x1=\"{N(P)}\" x2=\"{N(W)}\" y1=\"{N(H - 20 - f * max * k)}\" y2=\"{N(H - 20 - f * max * k)}\" stroke=\"var(--border)\"></line><text x=\"0\" y=\"{N(H - 16 - f * max * k)}\">{Math.Round(f * max)}</text></g>"));
        var bars = string.Concat(Labels.Select((l, i) => "<g>" + string.Concat(Series.Select((s, j) =>
            $"<rect x=\"{N(P + i * bw + 4 + j * gw)}\" y=\"{N(H - 20 - s.Values[i] * k)}\" width=\"{N(gw - 3)}\" height=\"{N(s.Values[i] * k)}\" rx=\"3\" fill=\"{E(s.Color)}\"><title>{E($"{s.Name} {l}: {s.Values[i]}")}</title></rect>")) +
            $"<text x=\"{N(P + i * bw + bw / 2 - 3)}\" y=\"{N(H - 4)}\">{E(l)}</text></g>"));
        output.TagName = "figure";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("m-0");
        output.Content.SetHtmlContent(
            $"<svg class=\"chart\" viewBox=\"0 0 {W} {H}\" role=\"img\" aria-label=\"{E(Label)}\">{grid}{bars}</svg>" +
            $"<figcaption class=\"legend\">{string.Concat(Series.Select(s => $"<span><i style=\"background:{E(s.Color)}\"></i>{E(s.Name)}</span>"))}</figcaption>");
    }
}

/// <summary><c>&lt;ds-line-chart label="…" values="@v" color="var(--extra1)" /&gt;</c></summary>
[HtmlTargetElement("ds-line-chart", TagStructure = TagStructure.WithoutEndTag)]
public sealed class LineChartTagHelper : TagHelper
{
    public string Label { get; set; } = "";
    public IReadOnlyList<double> Values { get; set; } = [];
    public string Color { get; set; } = "var(--extra1)";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        const double W = 360, H = 180;
        var max = Values.DefaultIfEmpty(1).Max() * 1.1;
        var pts = Values.Select((v, i) => (X: i * (W / Math.Max(1, Values.Count - 1)), Y: H - 10 - v / max * (H - 20))).ToList();
        var path = string.Join(' ', pts.Select((p, i) => $"{(i == 0 ? "M" : "L")}{N(p.X)} {N(p.Y)}"));
        var c = E(Color);
        var gid = "lc" + context.UniqueId.Replace("-", "")[..8];
        output.TagName = "svg";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("chart");
        output.Set("viewBox", $"0 0 {W} {H}");
        output.Set("role", "img");
        output.Set("aria-label", Label);
        output.Content.SetHtmlContent(
            $"<defs><linearGradient id=\"{gid}\" x1=\"0\" x2=\"0\" y1=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"{c}\" stop-opacity=\".35\"></stop><stop offset=\"1\" stop-color=\"{c}\" stop-opacity=\"0\"></stop></linearGradient></defs>" +
            $"<path d=\"{path} L{W} {H} L0 {H}Z\" fill=\"url(#{gid})\"></path><path d=\"{path}\" fill=\"none\" stroke=\"{c}\" stroke-width=\"3\" stroke-linejoin=\"round\"></path>" +
            string.Concat(pts.Select(p => $"<circle cx=\"{N(p.X)}\" cy=\"{N(p.Y)}\" r=\"3.5\" fill=\"var(--surface)\" stroke=\"{c}\" stroke-width=\"2\"></circle>")));
    }
}

/// <summary><c>&lt;ds-donut-chart label="…" parts="@parts" center="1 284" sub="users" /&gt;</c></summary>
[HtmlTargetElement("ds-donut-chart", TagStructure = TagStructure.WithoutEndTag)]
public sealed class DonutChartTagHelper : TagHelper
{
    public string Label { get; set; } = "";
    public IReadOnlyList<Part> Parts { get; set; } = [];
    public string Center { get; set; } = "";
    public string Sub { get; set; } = "";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        const double r = 60;
        var C = 2 * Math.PI * r;
        var total = Math.Max(1e-9, Parts.Sum(p => p.Value));
        double off = 0;
        var rings = string.Concat(Parts.Select(p =>
        {
            var len = C * p.Value / total;
            var s = $"<circle r=\"{r}\" cx=\"90\" cy=\"90\" fill=\"none\" stroke=\"{E(p.Color)}\" stroke-width=\"26\" stroke-dasharray=\"{N(len)} {N(C)}\" stroke-dashoffset=\"{N(-off)}\" transform=\"rotate(-90 90 90)\"><title>{E($"{p.Name}: {p.Value}")}</title></circle>";
            off += len;
            return s;
        }));
        output.TagName = "figure";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("m-0", "text-center");
        output.Content.SetHtmlContent(
            $"<svg class=\"chart\" viewBox=\"0 0 180 180\" style=\"max-width:220px;margin:auto\" role=\"img\" aria-label=\"{E(Label)}\">{rings}" +
            $"<text x=\"90\" y=\"86\" text-anchor=\"middle\" style=\"font-size:24px;font-weight:700;fill:var(--text)\">{E(Center)}</text><text x=\"90\" y=\"106\" text-anchor=\"middle\">{E(Sub)}</text></svg>" +
            $"<figcaption class=\"legend\" style=\"justify-content:center\">{string.Concat(Parts.Select(p => $"<span><i style=\"background:{E(p.Color)}\"></i>{E(p.Name)}</span>"))}</figcaption>");
    }
}
