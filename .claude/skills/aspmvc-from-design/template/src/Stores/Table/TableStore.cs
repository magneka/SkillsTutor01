using System.Collections.Concurrent;
using System.Globalization;
using DesignSystem.Config;

namespace DesignSystem.Stores.Table;

public enum SortDir { Asc, Desc }

/// <summary>Everything that decides which rows are shown. Lives in the URL (?q=&amp;dept=&amp;sort=name:asc&amp;page=2&amp;size=50).</summary>
public sealed record TableQuery(string Search = "", string Department = "", string? SortKey = null, SortDir Dir = SortDir.Asc, int Page = 1, int PageSize = 10)
{
    public static readonly string[] Keys = ["id", "name", "city", "department", "salary", "started", "active"];

    /// <summary>Clicking a column: same column flips the direction, a new column starts ascending. Back to page 1.</summary>
    public TableQuery ToggleSort(string key) =>
        this with { SortKey = key, Dir = SortKey == key && Dir == SortDir.Asc ? SortDir.Desc : SortDir.Asc, Page = 1 };

    public string SortParam => SortKey is null ? "" : $"{SortKey}:{(Dir == SortDir.Asc ? "asc" : "desc")}";

    public static (string? Key, SortDir Dir) ParseSort(string? s)
    {
        if (string.IsNullOrWhiteSpace(s)) return (null, SortDir.Asc);
        var p = s.Split(':');
        return Keys.Contains(p[0]) ? (p[0], p.Length > 1 && p[1] == "desc" ? SortDir.Desc : SortDir.Asc) : (null, SortDir.Asc);
    }
}

public sealed record TablePage(IReadOnlyList<PersonRow> Rows, int Total, int Page, int PageCount, TableQuery Query);

/// <summary>
/// Server-side table store: holds the rows and does filter + sort + paging.
/// Sorting uses the language's ICU collation (nb/nn: Æ Ø Å and Aa after Z; en: Å with A).
/// Distinct text values are ranked once per culture, so sorting 10,000 rows is an integer sort.
/// </summary>
public sealed class TableStore(DesignConfig config)
{
    private volatile List<PersonRow>? _rows;
    private readonly ConcurrentDictionary<(string Culture, string Key), Dictionary<string, int>> _ranks = new();
    private readonly ConcurrentDictionary<string, string[]> _search = new();

    public IReadOnlyList<PersonRow> Rows => _rows ??= DemoData.Generate(config.Table.DemoRows);
    public IReadOnlyList<int> PageSizes => config.Table.PageSizes;
    public DateTimeOffset LoadedAt { get; private set; } = DateTimeOffset.UtcNow;

    /// <summary>Simulated API call: reloads the rows after a short delay, or fails on request.</summary>
    public async Task<int> FetchAsync(bool fail = false, int delayMs = 700, CancellationToken ct = default)
    {
        await Task.Delay(delayMs, ct);
        if (fail) throw new HttpRequestException("HTTP 503");
        var rows = DemoData.Generate(config.Table.DemoRows);
        _rows = rows;
        _search.Clear();
        LoadedAt = DateTimeOffset.UtcNow;
        return rows.Count;
    }

    public TableQuery Normalize(TableQuery q) => q with
    {
        PageSize = config.Table.PageSizes.Contains(q.PageSize) ? q.PageSize : config.Table.DefaultPageSize,
        Page = Math.Max(1, q.Page),
        Search = q.Search ?? "",
        Department = q.Department ?? "",
    };

    public static string Money(decimal v, CultureInfo c) => v.ToString("N2", c);
    public static string Date(DateOnly d, CultureInfo c) => d.ToString(c.TwoLetterISOLanguageName == "en" ? "d MMM yyyy" : "d. MMM yyyy", c);

    /// <summary>Rows filtered by search + department and sorted with the culture's collation.</summary>
    public IReadOnlyList<PersonRow> Visible(TableQuery q, CultureInfo culture)
    {
        var rows = Rows;
        IEnumerable<PersonRow> o = rows;
        if (!string.IsNullOrEmpty(q.Department)) o = o.Where(r => r.Department == q.Department);
        var term = q.Search.Trim().ToLower(culture);
        if (term.Length > 0)
        {
            var hay = SearchText(culture, rows);
            o = o.Where(r => hay[r.Id - 1].Contains(term, StringComparison.Ordinal));
        }
        var list = o.ToList();
        if (q.SortKey is { } key)
        {
            var m = q.Dir == SortDir.Asc ? 1 : -1;
            Comparison<PersonRow> cmp = key switch
            {
                "id" => (a, b) => a.Id.CompareTo(b.Id),
                "salary" => (a, b) => a.Salary.CompareTo(b.Salary),
                "started" => (a, b) => a.Started.CompareTo(b.Started),
                "active" => (a, b) => a.Active.CompareTo(b.Active),
                _ => RankComparison(key, culture),
            };
            // OrderBy is stable: ties keep their original (id) order, like Array.prototype.sort
            list = [.. list.OrderBy(r => r, Comparer<PersonRow>.Create((a, b) => cmp(a, b) * m))];
        }
        return list;
    }

    public TablePage View(TableQuery query, CultureInfo culture)
    {
        var q = Normalize(query);
        var visible = Visible(q, culture);
        var pageCount = Math.Max(1, (int)Math.Ceiling(visible.Count / (double)q.PageSize));
        var page = Math.Min(q.Page, pageCount);
        return new TablePage(visible.Skip((page - 1) * q.PageSize).Take(q.PageSize).ToList(), visible.Count, page, pageCount, q with { Page = page });
    }

    private static string Text(PersonRow r, string key) => key switch { "name" => r.Name, "city" => r.City, "department" => r.Department, _ => "" };

    private Comparison<PersonRow> RankComparison(string key, CultureInfo culture)
    {
        var ranks = _ranks.GetOrAdd((culture.Name, key), _ =>
        {
            var distinct = Rows.Select(r => Text(r, key)).Distinct().ToList();
            var cmp = culture.CompareInfo;
            distinct.Sort((a, b) => cmp.Compare(a, b, CompareOptions.IgnoreCase));
            var d = new Dictionary<string, int>(distinct.Count);
            for (var i = 0; i < distinct.Count; i++) d[distinct[i]] = i > 0 && cmp.Compare(distinct[i - 1], distinct[i], CompareOptions.IgnoreCase) == 0 ? d[distinct[i - 1]] : i;
            return d;
        });
        return (a, b) => ranks[Text(a, key)].CompareTo(ranks[Text(b, key)]);
    }

    private string[] SearchText(CultureInfo c, IReadOnlyList<PersonRow> rows) => _search.GetOrAdd(c.Name, _ =>
        rows.Select(r => string.Join('\u0001', r.Name, r.City, r.Department, r.Id.ToString(c), Money(r.Salary, c), r.Started.ToString(c.DateTimeFormat.ShortDatePattern, c), Date(r.Started, c)).ToLower(c)).ToArray());
}
