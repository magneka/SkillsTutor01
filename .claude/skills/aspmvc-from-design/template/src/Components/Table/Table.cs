using DesignSystem.Components.Icon;
using DesignSystem.Components.Spinner;
using DesignSystem.I18n;
using DesignSystem.Stores.Table;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Table;

public sealed record Column(string Key, string Label, string Align = "left", bool Sortable = true);

/// <summary>A row of the current page: cells are already formatted (string, or IHtmlContent for markup like badges).</summary>
public sealed record DataRow(object Id, IReadOnlyList<object?> Cells);

/// <summary>Everything the presentational table shows. Filtering, sorting and paging happened in the store.</summary>
public sealed record DataTableModel(
    IReadOnlyList<Column> Columns, IReadOnlyList<DataRow> Rows, int Total, int Page, int PageCount, TableQuery Query,
    IReadOnlyList<int> PageSizes, string Caption, string Action, bool Loading = false);

/// <summary>Page numbers with gaps, so 1000+ pages stay usable: 1 … 4 5 [6] 7 8 … 1000 (null = gap).</summary>
public static class PageList
{
    public static IReadOnlyList<int?> Of(int page, int count)
    {
        var set = new SortedSet<int>(new[] { 1, count, page - 2, page - 1, page, page + 1, page + 2 }.Where(p => p >= 1 && p <= count));
        var o = new List<int?>();
        int? prev = null;
        foreach (var p in set) { if (prev is not null && p - prev > 1) o.Add(null); o.Add(p); prev = p; }
        return o;
    }
}

/// <summary>
/// <c>&lt;ds-data-table model="@Model.Table"&gt;&lt;ds-slot name="filters"&gt;…selects…&lt;/ds-slot&gt;&lt;/ds-data-table&gt;</c>
/// One GET form: search box, filters, sortable headers (submit buttons), rows-per-page select and pagination.
/// Works without JavaScript; table.js submits on change and shows the spinner.
/// </summary>
[HtmlTargetElement("ds-data-table")]
public sealed class DataTableTagHelper(Texts t) : TagHelper
{
    public DataTableModel Model { get; set; } = null!;

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var slots = Slots.Begin(context);
        await output.GetChildContentAsync();
        var m = Model;
        var q = m.Query;
        var from = m.Total == 0 ? 0 : (m.Page - 1) * q.PageSize + 1;
        var to = Math.Min(m.Page * q.PageSize, m.Total);
        string Align(Column c) => c.Align == "right" ? " style=\"text-align:right\"" : "";

        var head = string.Concat(m.Columns.Select(c =>
        {
            var dir = q.SortKey == c.Key ? (q.Dir == SortDir.Asc ? "ascending" : "descending") : "none";
            var inner = !c.Sortable ? E(c.Label) :
                $"<button type=\"submit\" name=\"s\" value=\"{E(q.ToggleSort(c.Key).SortParam)}\" class=\"sort-btn\" aria-label=\"{E(t.T("common:table.sortBy", new { col = c.Label }))}\">{E(c.Label)}{Icons.Svg("sort")}</button>";
            return $"<th scope=\"col\" aria-sort=\"{dir}\"{Align(c)}>{inner}</th>";
        }));

        string body;
        if (m.Loading)
            body = $"<tr><td colspan=\"{m.Columns.Count}\" class=\"text-center\">{SpinnerTagHelper.Markup(label: t["common:table.loading"])} {E(t["common:table.loading"])}</td></tr>";
        else if (m.Rows.Count == 0)
            body = $"<tr><td colspan=\"{m.Columns.Count}\" class=\"text-center text-muted\">{E(t["common:table.noRows"])}</td></tr>";
        else
            body = string.Concat(m.Rows.Select(r => "<tr>" + string.Concat(m.Columns.Select((c, i) =>
                $"<td data-label=\"{E(c.Label)}\"{Align(c)}>{Content(r.Cells.ElementAtOrDefault(i))}</td>")) + "</tr>"));

        var pager = PaginationTagHelper.Markup(t, m.Page, m.PageCount);
        var sizes = string.Concat(m.PageSizes.Select(n => $"<option value=\"{n}\"{A("selected", n == q.PageSize)}>{n}</option>"));

        output.TagName = "form";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("table-card");
        output.Set("method", "get");
        output.Set("action", m.Action);
        output.Set("data-table", true);
        output.Content.SetHtmlContent(
            // first submit button = what Enter in the search box presses (not the first sort button)
            "<button type=\"submit\" class=\"sr-only\" tabindex=\"-1\" aria-hidden=\"true\"></button>" +
            $"<input type=\"hidden\" name=\"sort\" value=\"{E(q.SortParam)}\">" +
            $"<div class=\"table-toolbar\"><input type=\"search\" name=\"q\" value=\"{E(q.Search)}\" placeholder=\"{E(t["common:table.search"])}\" aria-label=\"{E(t["common:table.search"])}\">" +
            $"{slots.Get("filters")}<span class=\"badge badge-neutral\" aria-live=\"polite\">{E(t.T("common:table.rowsCount", new { count = m.Total }))}</span></div>" +
            $"<div class=\"table-wrap\"{A("aria-busy", m.Loading ? "true" : null)}><table class=\"table table-hover table-stack\"><caption class=\"sr-only\">{E(m.Caption)}</caption>" +
            $"<thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>" +
            $"<div class=\"table-footer\"><label>{E(t["common:table.rows"])} <select name=\"size\">{sizes}</select></label>" +
            $"<span>{E(t.T("common:table.range", new { from, to, total = m.Total }))}</span>{pager}</div>");
    }
}

/// <summary><c>&lt;ds-pagination page="3" page-count="100" /&gt;</c>: submit buttons named "page" (use inside a GET form).</summary>
[HtmlTargetElement("ds-pagination", TagStructure = TagStructure.WithoutEndTag)]
public sealed class PaginationTagHelper(Texts t) : TagHelper
{
    public int Page { get; set; } = 1;
    public int PageCount { get; set; } = 1;

    public static string Markup(Texts t, int page, int count) =>
        $"<ul class=\"pagination\" aria-label=\"{E(t["common:table.pagination"])}\">" +
        $"<li><button type=\"submit\" name=\"page\" value=\"{page - 1}\"{A("disabled", page <= 1)} aria-label=\"{E(t["common:actions.previous"])}\">‹</button></li>" +
        string.Concat(PageList.Of(page, count).Select(p => p is null
            ? "<li><span class=\"pagination-gap\" aria-hidden=\"true\">…</span></li>"
            : $"<li><button type=\"submit\" name=\"page\" value=\"{p}\"{A("aria-current", p == page ? "page" : null)} aria-label=\"{E(t.T("common:table.page", new { n = p }))}\">{p}</button></li>")) +
        $"<li><button type=\"submit\" name=\"page\" value=\"{page + 1}\"{A("disabled", page >= count)} aria-label=\"{E(t["common:actions.next"])}\">›</button></li></ul>";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = null;
        output.Content.SetHtmlContent(Markup(t, Page, PageCount));
    }
}

/// <summary>
/// <c>&lt;ds-simple-table variant="table-striped table-hover" caption="…" head="@h" rows="@r" /&gt;</c>.
/// Variants: table-striped table-hover table-bordered table-sm table-head-primary table-head-dark table-stack
/// </summary>
[HtmlTargetElement("ds-simple-table", TagStructure = TagStructure.WithoutEndTag)]
public sealed class SimpleTableTagHelper : TagHelper
{
    public string Variant { get; set; } = "";
    public string Caption { get; set; } = "";
    public IReadOnlyList<string> Head { get; set; } = [];
    public IEnumerable<IEnumerable<object?>> Rows { get; set; } = [];

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("table-wrap");
        var head = string.Concat(Head.Select(h => $"<th scope=\"col\">{E(h)}</th>"));
        var rows = string.Concat(Rows.Select(r => "<tr>" + string.Concat(r.Select((c, j) => $"<td data-label=\"{E(Head.ElementAtOrDefault(j))}\">{Content(c)}</td>")) + "</tr>"));
        output.Content.SetHtmlContent($"<table class=\"{E(Cx("table", Variant))}\"><caption class=\"sr-only\">{E(Caption)}</caption><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table>");
    }
}
