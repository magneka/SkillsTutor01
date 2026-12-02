using DesignSystem.Components.Forms;
using DesignSystem.Components.Header;
using DesignSystem.Components.Modal;
using DesignSystem.Components.Table;
using DesignSystem.Components.Tabs;
using DesignSystem.Stores.Language;
using DesignSystem.Stores.Table;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;

namespace DesignSystem.Tests.Components;

public class InteractiveComponentTests : DsTest
{
    private static RenderFragment Para(string s) => b => { b.OpenElement(0, "p"); b.AddContent(1, s); b.CloseElement(); };

    [Fact]
    public void Tabs_switch_with_arrow_keys_and_skip_disabled_tabs()
    {
        var cut = RenderNb<Tabs>(p => p.Add(x => x.Label, "Demo").Add(x => x.Variant, "pills").Add(x => x.Items,
            [new TabItem("a", "A", Para("Panel A")), new TabItem("x", "X", null, Disabled: true), new TabItem("b", "B", Para("Panel B"))]));
        Assert.Equal("tabs tabs-pills", cut.Find(".tabs").ClassName);
        Assert.Equal("Panel A", cut.Find(".tab-panel:not([hidden])").TextContent);
        cut.Find("[role=tablist]").KeyDown(new KeyboardEventArgs { Key = "ArrowRight" });
        Assert.Equal("B", cut.Find("[role=tab][aria-selected=true]").TextContent);
        Assert.Equal("Panel B", cut.Find(".tab-panel:not([hidden])").TextContent);
        cut.Find("[role=tablist]").KeyDown(new KeyboardEventArgs { Key = "Home" });
        Assert.Equal("A", cut.Find("[role=tab][aria-selected=true]").TextContent);
        cut.FindAll("[role=tab]")[1].Click(); // disabled
        Assert.Equal("A", cut.Find("[role=tab][aria-selected=true]").TextContent);
    }

    [Theory]
    [InlineData(1, 1, "1")]
    [InlineData(1, 10, "1 2 3 … 10")]
    [InlineData(6, 1000, "1 … 4 5 6 7 8 … 1000")]
    public void Pagination_collapses_long_ranges(int page, int count, string expected) =>
        Assert.Equal(expected, string.Join(' ', Pagination.PageList(page, count).Select(p => p?.ToString() ?? "…")));

    [Fact]
    public void Data_table_is_presentational_and_raises_events()
    {
        string? sorted = null, searched = null; int? page = null, size = null;
        var rows = DemoData.Generate(3);
        var cut = RenderIn<DataTable<PersonRow>>("en", p => p
            .Add(x => x.Columns, [new Column<PersonRow>("name", "Name", r => r.Name), new Column<PersonRow>("id", "ID", r => r.Id.ToString(), "right", Sortable: false)])
            .Add(x => x.Rows, rows).Add(x => x.RowKey, r => r.Id).Add(x => x.Total, 10000).Add(x => x.Page, 2).Add(x => x.PageCount, 1000).Add(x => x.PageSize, 10)
            .Add(x => x.Sort, new SortState("name", SortDir.Desc)).Add(x => x.Caption, "People")
            .Add(x => x.OnSort, k => sorted = k).Add(x => x.OnSearch, s => searched = s).Add(x => x.OnPage, n => page = n).Add(x => x.OnPageSize, n => size = n));
        Assert.Equal(3, cut.FindAll("tbody tr").Count);
        Assert.Equal("descending", cut.Find("th").GetAttribute("aria-sort"));
        Assert.Single(cut.FindAll(".sort-btn"));
        Assert.Equal("11–20 of 10,000", cut.Find(".table-footer span").TextContent);
        cut.Find(".sort-btn").Click();
        cut.Find(".table-toolbar input").Input("Ås");
        cut.Find(".table-footer select").Change("50");
        cut.Find(".pagination [aria-current=page]").Click();
        Assert.Equal(("name", "Ås", 2, 50), (sorted, searched, page, size));
        Assert.Equal("Name", cut.Find("td").GetAttribute("data-label"));
    }

    [Fact]
    public void Text_field_wires_label_help_and_error()
    {
        string? value = null;
        var cut = RenderNb<TextField>(p => p.Add(x => x.Label, "Name").Add(x => x.Required, true).Add(x => x.Help, "Your name").Add(x => x.Error, "Required")
            .Add(x => x.ValueChanged, v => value = v).AddUnmatched("autocomplete", "name"));
        var input = cut.Find("input");
        Assert.Equal(input.Id, cut.Find("label").GetAttribute("for"));
        Assert.Equal("true", input.GetAttribute("aria-invalid"));
        Assert.Equal($"{input.Id}-h {input.Id}-e", input.GetAttribute("aria-describedby"));
        Assert.Equal("field is-invalid", cut.Find(".field").ClassName);
        Assert.Equal("name", input.GetAttribute("autocomplete"));
        input.Input("Kari");
        Assert.Equal("Kari", value);
    }

    [Fact]
    public void Choice_group_toggles_values()
    {
        string[] value = ["news"];
        var cut = RenderNb<ChoiceGroup>(p => p.Add(x => x.Type, "checkbox").Add(x => x.Legend, "Interests").Add(x => x.Value, value)
            .Add(x => x.Options, [new Option("news", "News"), new Option("events", "Events")]).Add(x => x.ValueChanged, v => value = v));
        cut.FindAll("input")[1].Change(true);
        Assert.Equal(["news", "events"], value);
        var radio = RenderNb<ChoiceGroup>(p => p.Add(x => x.Type, "radio").Add(x => x.Legend, "Contact").Add(x => x.Options, [new Option("a", "A"), new Option("b", "B")])
            .Add(x => x.ValueChanged, v => value = v));
        radio.FindAll("input")[1].Change(true);
        Assert.Equal(["b"], value);
        var sw = RenderNb<ChoiceGroup>(p => p.Add(x => x.Type, "switch").Add(x => x.Legend, "Prefs").Add(x => x.Options, [new Option("dark", "Dark")]));
        Assert.Equal("switch", sw.Find("input").GetAttribute("role"));
    }

    [Fact]
    public void Select_field_single_and_multiple()
    {
        string? one = null; string[]? many = null;
        var cut = RenderNb<SelectField>(p => p.Add(x => x.Label, "Country").Add(x => x.Placeholder, "Choose").Add(x => x.Options, [new Option("no", "Norway"), new Option("se", "Sweden")])
            .Add(x => x.ValueChanged, v => one = v));
        Assert.Equal(3, cut.FindAll("option").Count);
        cut.Find("select").Change("se");
        Assert.Equal("se", one);
        var multi = RenderNb<SelectField>(p => p.Add(x => x.Label, "Skills").Add(x => x.Multiple, true).Add(x => x.Options, [new Option("a", "A"), new Option("b", "B")])
            .Add(x => x.Values, ["b"]).Add(x => x.ValuesChanged, v => many = v));
        Assert.Equal(2, multi.FindAll("option").Count);
        Assert.True(multi.FindAll("option")[1].HasAttribute("selected"));
        multi.Find("select").Change(new ChangeEventArgs { Value = new[] { "a", "b" } });
        Assert.Equal(["a", "b"], many!);
    }

    [Fact]
    public void Form_alert_counts_errors_in_the_current_language()
    {
        Assert.Empty(RenderNb<FormAlert>().FindAll(".alert"));
        Assert.Contains("2 fields need your attention.", RenderIn<FormAlert>("en", p => p.Add(x => x.Count, 2)).Markup);
    }

    [Fact]
    public void Confirm_dialog_opens_a_native_dialog_and_alert_has_one_button()
    {
        var confirmed = false;
        var cut = RenderIn<ConfirmDialog>("en", p => p.Add(x => x.Open, true).Add(x => x.Title, "Save?").Add(x => x.Message, "Sure?").Add(x => x.OnConfirm, () => confirmed = true));
        Assert.Equal(2, cut.FindAll(".modal-footer button").Count);
        Assert.Equal("Cancel", cut.Find(".modal-footer button").TextContent);
        Assert.Contains(JSInterop.Invocations, i => i.Identifier == "ds.dialog" && i.Arguments[1] is true);
        cut.Find("[data-modal-close=ok]").Click();
        Assert.True(confirmed);
        var alert = RenderNb<ConfirmDialog>(p => p.Add(x => x.Alert, true).Add(x => x.Title, "Note"));
        Assert.Single(alert.FindAll(".modal-footer button"));
    }

    [Fact]
    public void Top_menu_marks_the_current_page_and_group()
    {
        Get<NavigationManager>().NavigateTo("table");
        var cut = RenderIn<TopMenu>("en");
        Assert.Equal("Tables", cut.Find(".sub-menu a[aria-current=page]").TextContent);
        Assert.Equal("Components", cut.Find(".nav-link[aria-current=page]").TextContent.Trim());
        Assert.Equal(Navigation.Nav.Count, cut.FindAll(".nav-list > li").Count);
        cut.Find(".nav-toggle").Click();
        Assert.Contains("open", cut.Find("#main-nav").ClassName);
        var group = cut.Find(".has-sub .nav-link");
        group.Click();
        Assert.Equal("true", cut.Find(".has-sub .nav-link").GetAttribute("aria-expanded"));
    }

    [Fact]
    public void Language_switcher_sets_the_store()
    {
        var cut = RenderNb<LanguageSwitcher>();
        Assert.Equal(T.Config.I18n.Languages.Count, cut.FindAll("option").Count);
        cut.Find("select").Change("nn");
        Assert.Equal("nn", Get<LanguageStore>().Language);
    }
}
