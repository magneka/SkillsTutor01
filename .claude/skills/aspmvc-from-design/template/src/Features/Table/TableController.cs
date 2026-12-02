using System.Text.Json;
using DesignSystem.Components.Table;
using DesignSystem.I18n;
using DesignSystem.Infrastructure;
using DesignSystem.Stores.Table;
using Microsoft.AspNetCore.Html;
using Microsoft.AspNetCore.Mvc;
using static DesignSystem.Components.Html;

namespace DesignSystem.Features.Table;

public sealed record TableModel(DataTableModel Table, IReadOnlyList<string> Departments, IReadOnlyList<object?[]> Sample, IReadOnlyList<string> SampleHead);

/// <summary>
/// 10,000 rows with search, department filter, sort and paging. The query lives in the URL
/// (?q=&amp;dept=&amp;sort=name:asc&amp;page=2&amp;size=50); a bare /table restores the last query from the session.
/// </summary>
[Route("/table")]
public sealed class TableController(TableStore store, Texts text) : Controller
{
    private const string SessionKey = "table:query";

    [HttpGet("")]
    public IActionResult Index([FromQuery] string? q, [FromQuery] string? dept, [FromQuery] string? sort, [FromQuery] string? s, [FromQuery] int? page, [FromQuery] int? size)
    {
        TableQuery query;
        if (Request.Query.Count == 0 && HttpContext.Session.GetString(SessionKey) is { } saved)
            query = JsonSerializer.Deserialize<TableQuery>(saved)!;
        else
        {
            // "s" = a clicked column header (already toggled), "sort" = the current sort kept by the form
            var (key, dir) = TableQuery.ParseSort(s ?? sort);
            query = new TableQuery(q ?? "", dept ?? "", key, dir, s is null ? page ?? 1 : 1, size ?? 0);
        }
        var view = store.View(query, text.Culture);
        HttpContext.Session.SetString(SessionKey, JsonSerializer.Serialize(view.Query));
        return View(Build(view));
    }

    /// <summary>Simulated API call (700 ms): reloads the rows, or fails with HTTP 503. Toasts the result in the current language.</summary>
    [HttpPost("reload")]
    public async Task<IActionResult> Reload([FromForm] bool fail, [FromForm] string? returnUrl, CancellationToken ct)
    {
        try { TempData.Toast("success", text.T("table.loaded", new { count = await store.FetchAsync(fail, ct: ct) })); }
        catch (HttpRequestException e) { TempData.Toast("danger", text.T("table.failed", new { error = e.Message })); }
        return LocalRedirect(Url.IsLocalUrl(returnUrl) ? returnUrl! : "~/table");
    }

    private TableModel Build(TablePage view)
    {
        var t = text.Page("table");
        var c = text.Culture;
        HtmlString Badge(bool active) => new($"<span class=\"badge {(active ? "badge-success" : "badge-neutral")}\">{E(active ? t["active"] : t["inactive"])}</span>");
        var columns = new List<Column>
        {
            new("id", t["c.id"], "right"), new("name", t["c.name"]), new("city", t["c.city"]), new("department", t["c.department"]),
            new("salary", t["c.salary"], "right"), new("started", t["c.started"]), new("active", t["c.active"]),
        };
        var rows = view.Rows.Select(r => new DataRow(r.Id, [r.Id.ToString("N0", c), r.Name, r.City, r.Department, TableStore.Money(r.Salary, c), TableStore.Date(r.Started, c), Badge(r.Active)])).ToList();
        var table = new DataTableModel(columns, rows, view.Total, view.Page, view.PageCount, view.Query, store.PageSizes, t["caption"], $"{Request.PathBase}/table");
        var sample = view.Rows.Take(4).Select(r => new object?[] { r.Name, r.City, Badge(r.Active), TableStore.Money(r.Salary, c) }).ToList();
        return new TableModel(table, DemoData.Departments, sample, [t["c.name"], t["c.city"], t["c.active"], t["c.salary"]]);
    }
}
