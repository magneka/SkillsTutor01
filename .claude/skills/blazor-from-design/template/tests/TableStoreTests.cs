using System.Diagnostics;
using System.Globalization;
using DesignSystem.Stores.Table;

namespace DesignSystem.Tests;

public class TableStoreTests
{
    private static readonly CultureInfo Nb = CultureInfo.GetCultureInfo("nb-NO"), En = CultureInfo.GetCultureInfo("en-GB");

    private static TableStore WithNames(params string[] names)
    {
        var s = new TableStore(T.Config);
        s.SetRows(names.Select((n, i) => new PersonRow(i + 1, n, "Oslo", i % 2 == 1 ? "Design" : "Salg", 1000.5m * (i + 1), new DateOnly(2020, 1, i % 9 + 1), true)).ToList());
        return s;
    }

    [Fact]
    public void Sorts_ae_oe_aa_after_z_in_Norwegian_but_aa_with_a_in_English()
    {
        var s = WithNames("Åse", "Zara", "Anders", "Øystein", "Ærlend");
        s.ToggleSort("name");
        Assert.Equal(["Anders", "Zara", "Ærlend", "Øystein", "Åse"], s.Visible(Nb).Select(r => r.Name));
        var en = s.Visible(En).Select(r => r.Name).ToList();
        Assert.True(en.IndexOf("Åse") < en.IndexOf("Zara"));
    }

    [Fact]
    public void Toggles_direction_and_sorts_numbers_numerically()
    {
        var s = WithNames("a", "b", "c");
        s.ToggleSort("salary"); s.ToggleSort("salary");
        Assert.Equal(SortDir.Desc, s.Sort!.Dir);
        Assert.Equal([3, 2, 1], s.Visible(Nb).Select(r => r.Id));
    }

    [Fact]
    public void Filters_by_search_incl_formatted_numbers_and_department()
    {
        var s = WithNames("Kari", "Ola", "Kåre", "Nils");
        s.SetSearch("kå");
        Assert.Equal(["Kåre"], s.Visible(Nb).Select(r => r.Name));
        s.SetSearch(2001m.ToString("N2", Nb)); // "2 001,00" with the culture's own group separator
        Assert.Single(s.Visible(Nb));
        s.SetSearch(""); s.SetDepartment("Design");
        Assert.All(s.Visible(Nb), r => Assert.Equal("Design", r.Department));
    }

    [Fact]
    public void Pages_through_10000_rows_quickly()
    {
        var s = new TableStore(T.Config);
        s.SetRows(DemoData.Generate(10000));
        s.SetPageSize(50); s.SetPage(3);
        var sw = Stopwatch.StartNew();
        s.ToggleSort("city");
        var page = s.View(Nb);
        Assert.True(sw.ElapsedMilliseconds < 500, $"{sw.ElapsedMilliseconds} ms");
        Assert.Equal((10000, 1, 200, 50), (page.Total, page.Page, page.PageCount, page.Rows.Count));
        Assert.Equal("Arendal", page.Rows[0].City);
        s.ToggleSort("city");
        Assert.Equal("Ås", s.View(Nb).Rows[0].City);
    }

    [Fact]
    public void Resets_to_page_one_when_the_query_changes_and_clamps_the_page()
    {
        var s = WithNames(Enumerable.Range(1, 30).Select(i => $"n{i}").ToArray());
        s.SetPage(3);
        Assert.Equal(3, s.View(Nb).Page);
        s.SetSearch("n1");
        Assert.Equal(1, s.Page);
        s.SetPage(99);
        Assert.Equal(s.View(Nb).PageCount, s.View(Nb).Page);
        s.SetPageSize(7); // not in config: default
        Assert.Equal(T.Config.Table.DefaultPageSize, s.PageSize);
    }

    [Fact]
    public async Task Fetch_sets_status_and_fails_on_request()
    {
        var s = new TableStore(T.Config);
        var statuses = new List<LoadStatus>();
        s.Changed += () => statuses.Add(s.Status);
        Assert.Equal(T.Config.Table.DemoRows, await s.FetchAsync(delayMs: 1));
        Assert.Equal([LoadStatus.Loading, LoadStatus.Succeeded], statuses);
        await Assert.ThrowsAsync<HttpRequestException>(() => s.FetchAsync(fail: true, delayMs: 1));
        Assert.Equal(LoadStatus.Failed, s.Status);
        Assert.Equal("HTTP 503", s.Error);
    }

    [Fact]
    public void Demo_data_is_deterministic() =>
        Assert.Equal(DemoData.Generate(20).Select(r => r.Name), DemoData.Generate(20).Select(r => r.Name));
}
