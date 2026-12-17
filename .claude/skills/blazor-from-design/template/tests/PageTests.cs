using DesignSystem.Layout;
using DesignSystem.Pages.Board;
using DesignSystem.Pages.Buttons;
using DesignSystem.Pages.Colors;
using DesignSystem.Pages.Dashboard;
using DesignSystem.Pages.Forms;
using DesignSystem.Pages.Grid;
using DesignSystem.Pages.HeaderFooter;
using DesignSystem.Pages.Home;
using DesignSystem.Pages.Media;
using DesignSystem.Pages.Modals;
using DesignSystem.Pages.Panels;
using DesignSystem.Pages.Spinner;
using DesignSystem.Pages.Table;
using DesignSystem.Pages.Tabs;
using DesignSystem.Pages.Typography;
using DesignSystem.Stores.Board;
using DesignSystem.Stores.Language;
using DesignSystem.Stores.Table;
using DesignSystem.Stores.Toasts;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;
using Microsoft.AspNetCore.Components.Web;

namespace DesignSystem.Tests;

public class PageTests : DsTest
{
    public static readonly Type[] Pages = [typeof(HomePage), typeof(ColorsPage), typeof(TypographyPage), typeof(GridPage), typeof(ButtonsPage), typeof(TabsPage), typeof(FormsPage),
        typeof(TablePage), typeof(BoardPage), typeof(ModalsPage), typeof(SpinnerPage), typeof(PanelsPage), typeof(MediaPage), typeof(DashboardPage), typeof(HeaderFooterPage)];

    public static TheoryData<string, string> PagesAndLanguages()
    {
        var d = new TheoryData<string, string>();
        foreach (var p in Pages) foreach (var l in new[] { "nb", "nn", "en" }) d.Add(p.Name, l);
        return d;
    }

    [Theory]
    [MemberData(nameof(PagesAndLanguages))]
    public void Every_page_renders_in_every_language_without_raw_keys(string page, string lang)
    {
        Get<TableStore>().SetRows(DemoData.Generate(50));
        var cut = Render(b => { b.OpenComponent<CascadingValue<DesignSystem.I18n.Texts>>(0); b.AddAttribute(1, "Value", SetLang(lang));
            b.AddAttribute(2, "ChildContent", (RenderFragment)(c => { c.OpenComponent(0, Pages.Single(p => p.Name == page)); c.CloseComponent(); })); b.CloseComponent(); });
        Assert.NotEmpty(cut.FindAll("h1, h2"));
        var raw = T.RawKey().Matches(cut.Find("*").TextContent + string.Concat(cut.FindAll("[aria-label]").Select(e => e.GetAttribute("aria-label")))).Select(m => m.Value).ToList();
        Assert.True(raw.Count == 0, $"{page}/{lang}: untranslated {string.Join(", ", raw.Distinct())}");
    }

    private DesignSystem.I18n.Texts SetLang(string lang) { var l = Get<LanguageStore>(); l.SetLanguage(lang); return l.Texts; }

    [Fact]
    public void Every_routed_page_has_a_route_in_the_menu()
    {
        var routes = Pages.SelectMany(p => p.GetCustomAttributes(typeof(RouteAttribute), false).Cast<RouteAttribute>()).Select(r => r.Template).ToHashSet();
        Assert.All(Navigation.AllPages, p => Assert.Contains(p.Path, routes));
        Assert.Contains("/", routes);
    }

    [Fact]
    public void Table_page_fetches_rows_and_toasts_in_the_current_language()
    {
        var cut = Render(b => { b.OpenComponent<CascadingValue<DesignSystem.I18n.Texts>>(0); b.AddAttribute(1, "Value", SetLang("en"));
            b.AddAttribute(2, "ChildContent", (RenderFragment)(c => { c.OpenComponent<TablePage>(0); c.CloseComponent(); })); b.CloseComponent(); });
        Assert.NotEmpty(cut.FindAll(".table-card tbody .spinner"));
        cut.WaitForAssertion(() => Assert.Equal(10, cut.FindAll(".table-card tbody tr td[data-label]").Count / 7), TimeSpan.FromSeconds(5));
        Assert.Contains("of 10,000", cut.Find(".table-footer span").TextContent);
        cut.WaitForAssertion(() => Assert.Contains(Get<ToastStore>().Items, t => t.Type == "success" && t.Text == "Fetched 10000 rows."));
    }

    [Fact]
    public void Forms_page_keeps_the_draft_and_enables_save_only_when_valid()
    {
        RenderFragment page = b => { b.OpenComponent<CascadingValue<DesignSystem.I18n.Texts>>(0); b.AddAttribute(1, "Value", SetLang("en"));
            b.AddAttribute(2, "ChildContent", (RenderFragment)(c => { c.OpenComponent<FormsPage>(0); c.CloseComponent(); })); b.CloseComponent(); };
        var cut = Render(page);
        Assert.True(cut.Find("form [type=submit]").HasAttribute("disabled"));
        cut.Find("input[name=name]").Input("K");
        Assert.Equal("Enter at least 2 characters.", cut.Find("input[name=name]").ParentElement!.QuerySelector(".field-error")!.TextContent);
        Assert.NotNull(cut.Find("form .form-alert"));
        cut.Find("form").Submit();
        Assert.True(cut.FindAll(".field-error").Count > 5); // a failed submit shows every error
        var again = Render(page);
        Assert.Equal("K", again.Find("input[name=name]").GetAttribute("value"));
    }

    [Fact]
    public void Board_page_sorts_lanes_for_the_language_and_keeps_moves_in_the_store()
    {
        RenderFragment page = b => { b.OpenComponent<CascadingValue<DesignSystem.I18n.Texts>>(0); b.AddAttribute(1, "Value", SetLang("nb"));
            b.AddAttribute(2, "ChildContent", (RenderFragment)(c => { c.OpenComponent<BoardPage>(0); c.CloseComponent(); })); b.CloseComponent(); };
        var cut = Render(page);
        Assert.Equal(["Ada Lovelace", "Alan Turing", "Grace Hopper", "Margaret Hamilton", "Ikke tildelt"], cut.FindAll(".board-lane").Select(l => l.GetAttribute("aria-label")));
        var progress = cut.FindAll(".board-col-head")[1];
        Assert.Contains("is-over-limit", progress.ClassName);
        Assert.Equal("Pågår", progress.QuerySelector("span")!.TextContent);
        Assert.Equal("4 / maks 3", progress.QuerySelector(".board-count")!.TextContent.Replace(", over grensen", ""));
        Assert.Equal("Design oppsummeringen i kassen", cut.Find(".board-card[data-id='DS-101'] .board-card-title").TextContent);
        Assert.Equal("Kasse", cut.Find(".board-card[data-id='DS-101'] .epic-tag").TextContent.Replace("Epos: ", ""));
        cut.Find(".board-card[data-id='DS-101']").KeyDown(new KeyboardEventArgs { Key = " " });
        cut.Find(".board-card[data-id='DS-101']").KeyDown(new KeyboardEventArgs { Key = "ArrowRight" });
        cut.Find(".board-card[data-id='DS-101']").KeyDown(new KeyboardEventArgs { Key = " " });
        Assert.Equal("progress", Get<BoardStore>().Cards.Single(c => c.Id == "DS-101").Status);
        Assert.Null(Get<BoardStore>().Cards.Single(c => c.Id == "DS-101").Title); // titles are not stored
        var again = Render(page);
        Assert.Equal("Ada Lovelace, Pågår", again.Find(".board-card[data-id='DS-101']").ParentElement!.GetAttribute("aria-label"));
    }

    [Fact]
    public void Layout_switches_language_without_reload()
    {
        var cut = Render<MainLayout>(p => p.Add(x => x.Body, (RenderFragment)(b => b.AddContent(0, "body"))));
        var first = cut.Find(".main-nav .nav-link").TextContent;
        cut.Find(".lang-switch select").Change("en");
        cut.WaitForAssertion(() => Assert.Equal("Foundations", cut.Find(".main-nav .nav-link").TextContent.Trim()));
        Assert.NotEqual(first, cut.Find(".main-nav .nav-link").TextContent);
        Assert.Contains(JSInterop.Invocations, i => i.Identifier == "ds.setLang" && (string?)i.Arguments[0] == "en");
        Assert.StartsWith("html:root{", cut.Find("style#ds-theme").TextContent);
    }
}
