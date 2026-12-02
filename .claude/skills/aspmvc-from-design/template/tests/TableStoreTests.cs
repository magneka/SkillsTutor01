using System.Diagnostics;
using System.Globalization;
using DesignSystem.Components.Table;
using DesignSystem.Stores.Table;

namespace DesignSystem.Tests;

public class TableStoreTests
{
    private static readonly TableStore Store = new(T.Config);
    private static readonly CultureInfo Nb = new("nb-NO"), En = new("en-GB");

    [Fact]
    public void Demo_data_is_deterministic()
    {
        var a = DemoData.Generate(100);
        Assert.Equal(a, DemoData.Generate(100));
        Assert.Equal(T.Config.Table.DemoRows, Store.Rows.Count);
        Assert.All(a, r => Assert.InRange(r.Salary, 420000m, 1400000m));
    }

    [Fact]
    public void Norwegian_sorting_puts_Æ_Ø_Å_and_Aa_after_Z()
    {
        var asc = Store.Visible(new TableQuery(SortKey: "city"), Nb).Select(r => r.City).Distinct().ToList();
        Assert.Equal("Arendal", asc[0]);
        Assert.True(asc.IndexOf("Zürich") < asc.IndexOf("Ørsta"));
        Assert.True(asc.IndexOf("Ørsta") < asc.IndexOf("Aalborg"));
        Assert.Equal("Ås", asc[^1]);
    }

    [Fact]
    public void English_sorting_puts_Å_with_A()
    {
        var asc = Store.Visible(new TableQuery(SortKey: "city"), En).Select(r => r.City).Distinct().ToList();
        Assert.Equal("Aalborg", asc[0]);
        Assert.Equal("Zürich", asc[^1]);
    }

    [Fact]
    public void Sorts_numbers_dates_and_booleans_both_ways()
    {
        var desc = Store.Visible(new TableQuery(SortKey: "salary", Dir: SortDir.Desc), Nb);
        Assert.True(desc[0].Salary >= desc[^1].Salary);
        var started = Store.Visible(new TableQuery(SortKey: "started"), Nb);
        Assert.True(started[0].Started <= started[^1].Started);
        Assert.False(Store.Visible(new TableQuery(SortKey: "active"), Nb)[0].Active);
    }

    [Fact]
    public void Search_and_department_filter()
    {
        var hits = Store.Visible(new TableQuery(Search: "ørsta"), Nb);
        Assert.NotEmpty(hits);
        Assert.All(hits, r => Assert.True(r.City == "Ørsta" || r.Name.Contains("Ørsta")));
        var dept = Store.Visible(new TableQuery(Department: "Salg"), Nb);
        Assert.All(dept, r => Assert.Equal("Salg", r.Department));
        // formatted values are searchable in the current language (salary with decimal comma in nb)
        var money = TableStore.Money(Store.Rows[0].Salary, Nb);
        Assert.Contains(Store.Rows[0], Store.Visible(new TableQuery(Search: money), Nb));
    }

    [Fact]
    public void Pages_and_clamps()
    {
        var v = Store.View(new TableQuery(Page: 3, PageSize: 50), Nb);
        Assert.Equal(50, v.Rows.Count);
        Assert.Equal(101, v.Rows[0].Id);
        Assert.Equal(200, v.PageCount);
        Assert.Equal(200, Store.View(new TableQuery(Page: 9999, PageSize: 50), Nb).Page);
        Assert.Equal(T.Config.Table.DefaultPageSize, Store.View(new TableQuery(PageSize: 7), Nb).Query.PageSize);
    }

    [Fact]
    public void Toggling_sort_flips_direction_and_resets_the_page()
    {
        var q = new TableQuery(Page: 5).ToggleSort("name");
        Assert.Equal(("name", SortDir.Asc, 1), (q.SortKey, q.Dir, q.Page));
        Assert.Equal(SortDir.Desc, q.ToggleSort("name").Dir);
        Assert.Equal(SortDir.Asc, q.ToggleSort("name").ToggleSort("city").Dir);
        Assert.Equal(("city", SortDir.Desc), TableQuery.ParseSort("city:desc"));
        Assert.Equal((null, SortDir.Asc), TableQuery.ParseSort("drop table"));
    }

    [Fact]
    public void Sorting_10000_rows_is_fast()
    {
        Store.Visible(new TableQuery(SortKey: "name"), Nb); // warm the per-culture ranks
        var sw = Stopwatch.StartNew();
        Store.View(new TableQuery(SortKey: "name", Dir: SortDir.Desc, Search: "a"), Nb);
        Assert.True(sw.ElapsedMilliseconds < 500, $"{sw.ElapsedMilliseconds} ms");
    }

    [Fact]
    public async Task Fetch_reloads_or_fails()
    {
        var store = new TableStore(T.Config);
        Assert.Equal(T.Config.Table.DemoRows, await store.FetchAsync(delayMs: 1));
        await Assert.ThrowsAsync<HttpRequestException>(() => store.FetchAsync(fail: true, delayMs: 1));
    }

    [Fact]
    public void Page_list_collapses_long_ranges()
    {
        Assert.Equal(new int?[] { 1, null, 4, 5, 6, 7, 8, null, 1000 }, PageList.Of(6, 1000));
        Assert.Equal(new int?[] { 1, 2, 3 }, PageList.Of(1, 3));
        Assert.Equal(new int?[] { 1 }, PageList.Of(1, 1));
    }
}
