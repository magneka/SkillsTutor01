using System.Globalization;
using DesignSystem.Config;

namespace DesignSystem.Stores.Table;

public enum SortDir { Asc, Desc }
public enum LoadStatus { Idle, Loading, Succeeded, Failed }

public sealed record SortState(string Key, SortDir Dir);

/// <summary>The rows of the current page, already filtered and sorted.</summary>
public sealed record TableView(IReadOnlyList<PersonRow> Rows, int Total, int Page, int PageCount);

/// <summary>
/// Table store (the counterpart of the Redux table slice): data, load status, search, department filter, sort and paging.
/// Filtering and sorting happen here, memoized per culture (<see cref="Visible"/>, <see cref="View"/>); the DataTable component is presentational.
/// Sorting uses the language's ICU collation (nb/nn: Æ Ø Å and Aa after Z; en: Å with A). Distinct texts are ranked once per culture,
/// so sorting 10,000 rows is an integer sort.
/// </summary>
public sealed class TableStore(DesignConfig config) : Store
{
    public static readonly string[] Keys = ["id", "name", "city", "department", "salary", "started", "active"];

    public IReadOnlyList<PersonRow> Rows { get; private set; } = [];
    public LoadStatus Status { get; private set; } = LoadStatus.Idle;
    public string? Error { get; private set; }
    public string Search { get; private set; } = "";
    public string Department { get; private set; } = "";
    public SortState? Sort { get; private set; }
    public int Page { get; private set; } = 1;
    public int PageSize { get; private set; } = config.Table.DefaultPageSize;
    public IReadOnlyList<int> PageSizes => config.Table.PageSizes;

    // ---------- actions ----------
    public void SetSearch(string s) { Search = s ?? ""; Page = 1; Notify(); }
    public void SetDepartment(string d) { Department = d ?? ""; Page = 1; Notify(); }

    /// <summary>Same column flips the direction, a new column starts ascending. Back to page 1.</summary>
    public void ToggleSort(string key)
    {
        Sort = Sort?.Key == key ? Sort with { Dir = Sort.Dir == SortDir.Asc ? SortDir.Desc : SortDir.Asc } : new SortState(key, SortDir.Asc);
        Page = 1;
        Notify();
    }

    public void SetPage(int p) { Page = Math.Max(1, p); Notify(); }
    public void SetPageSize(int n) { PageSize = config.Table.PageSizes.Contains(n) ? n : config.Table.DefaultPageSize; Page = 1; Notify(); }

    /// <summary>Replaces the data (what a successful fetch does).</summary>
    public void SetRows(IReadOnlyList<PersonRow> rows)
    {
        Rows = rows; Status = LoadStatus.Succeeded; Error = null; Page = 1;
        _ranks.Clear(); _search.Clear(); _memo = null;
        Notify();
    }

    /// <summary>Simulated API call: demo rows after a short delay, or "HTTP 503" on request. Returns the row count.</summary>
    public async Task<int> FetchAsync(bool fail = false, int delayMs = 700)
    {
        Status = LoadStatus.Loading; Error = null; Notify();
        await Task.Delay(delayMs);
        if (fail) { Status = LoadStatus.Failed; Error = "HTTP 503"; Notify(); throw new HttpRequestException("HTTP 503"); }
        var rows = DemoData.Generate(config.Table.DemoRows);
        SetRows(rows);
        return rows.Count;
    }

    // ---------- selectors ----------
    public static string Money(decimal v, CultureInfo c) => v.ToString("N2", c);
    public static string Date(DateOnly d, CultureInfo c) => d.ToString(c.TwoLetterISOLanguageName == "en" ? "d MMM yyyy" : "d. MMM yyyy", c);

    private (IReadOnlyList<PersonRow> Rows, string Search, string Dept, SortState? Sort, string Culture, List<PersonRow> Result)? _memo;
    private readonly Dictionary<(string Culture, string Key), Dictionary<string, int>> _ranks = [];
    private readonly Dictionary<string, string[]> _search = [];

    /// <summary>Rows filtered by search + department and sorted with the culture's collation (memoized).</summary>
    public IReadOnlyList<PersonRow> Visible(CultureInfo culture)
    {
        if (_memo is { } m && ReferenceEquals(m.Rows, Rows) && m.Search == Search && m.Dept == Department && m.Sort == Sort && m.Culture == culture.Name) return m.Result;
        IEnumerable<PersonRow> o = Rows;
        if (Department.Length > 0) o = o.Where(r => r.Department == Department);
        var term = Search.Trim().ToLower(culture);
        if (term.Length > 0)
        {
            var hay = SearchText(culture);
            var index = Rows.Select((r, i) => (r, i)).ToDictionary(x => x.r.Id, x => x.i);
            o = o.Where(r => hay[index[r.Id]].Contains(term, StringComparison.Ordinal));
        }
        var list = o.ToList();
        if (Sort is { } s)
        {
            var k = s.Dir == SortDir.Asc ? 1 : -1;
            Comparison<PersonRow> cmp = s.Key switch
            {
                "id" => (a, b) => a.Id.CompareTo(b.Id),
                "salary" => (a, b) => a.Salary.CompareTo(b.Salary),
                "started" => (a, b) => a.Started.CompareTo(b.Started),
                "active" => (a, b) => a.Active.CompareTo(b.Active),
                _ => RankComparison(s.Key, culture),
            };
            // OrderBy is stable: ties keep their original order, like Array.prototype.sort
            list = [.. list.OrderBy(r => r, Comparer<PersonRow>.Create((a, b) => cmp(a, b) * k))];
        }
        _memo = (Rows, Search, Department, Sort, culture.Name, list);
        return list;
    }

    /// <summary>The current page of the visible rows.</summary>
    public TableView View(CultureInfo culture)
    {
        var visible = Visible(culture);
        var pageCount = Math.Max(1, (int)Math.Ceiling(visible.Count / (double)PageSize));
        var page = Math.Min(Page, pageCount);
        return new TableView(visible.Skip((page - 1) * PageSize).Take(PageSize).ToList(), visible.Count, page, pageCount);
    }

    private static string Text(PersonRow r, string key) => key switch { "name" => r.Name, "city" => r.City, "department" => r.Department, _ => "" };

    private Comparison<PersonRow> RankComparison(string key, CultureInfo culture)
    {
        if (!_ranks.TryGetValue((culture.Name, key), out var ranks))
        {
            var distinct = Rows.Select(r => Text(r, key)).Distinct().ToList();
            var cmp = culture.CompareInfo;
            distinct.Sort((a, b) => cmp.Compare(a, b, CompareOptions.IgnoreCase));
            ranks = new Dictionary<string, int>(distinct.Count);
            for (var i = 0; i < distinct.Count; i++)
                ranks[distinct[i]] = i > 0 && cmp.Compare(distinct[i - 1], distinct[i], CompareOptions.IgnoreCase) == 0 ? ranks[distinct[i - 1]] : i;
            _ranks[(culture.Name, key)] = ranks;
        }
        return (a, b) => ranks[Text(a, key)].CompareTo(ranks[Text(b, key)]);
    }

    private string[] SearchText(CultureInfo c)
    {
        if (!_search.TryGetValue(c.Name, out var hay))
            _search[c.Name] = hay = Rows.Select(r => string.Join('\u0001', r.Name, r.City, r.Department, r.Id.ToString(c), Money(r.Salary, c),
                r.Started.ToString(c.DateTimeFormat.ShortDatePattern, c), Date(r.Started, c)).ToLower(c)).ToArray();
        return hay;
    }
}
