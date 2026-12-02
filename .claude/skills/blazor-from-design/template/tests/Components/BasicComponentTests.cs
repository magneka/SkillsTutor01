using DesignSystem.Components.Buttons;
using DesignSystem.Components.Colors;
using DesignSystem.Components.Dashboard;
using DesignSystem.Components.Grid;
using DesignSystem.Components.Icon;
using DesignSystem.Components.Media;
using DesignSystem.Components.Panels;
using DesignSystem.Components.Spinner;
using DesignSystem.Components.Typography;
using DesignSystem.Stores.Toasts;
using DesignSystem.Theme;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Tests.Components;

public class BasicComponentTests : DsTest
{
    [Fact]
    public void Button_maps_props_to_design_system_classes()
    {
        var clicks = 0;
        var cut = Render<Button>(p => p.Add(x => x.Variant, "danger").Add(x => x.Appearance, "outline").Add(x => x.Size, "sm").Add(x => x.Icon, "trash")
            .Add(x => x.Loading, true).Add(x => x.Tooltip, "Delete").AddUnmatched("aria-label", "Delete").Add(x => x.OnClick, () => clicks++));
        var b = cut.Find("button");
        Assert.Equal("btn btn-danger btn-outline btn-sm is-loading", b.ClassName);
        Assert.Equal("true", b.GetAttribute("aria-busy"));
        Assert.Equal("Delete", b.GetAttribute("data-tip"));
        Assert.Equal("Delete", b.GetAttribute("aria-label"));
        Assert.NotNull(cut.Find("use[href='#i-trash']"));
        b.Click();
        Assert.Equal(1, clicks);
        Assert.Equal("btn", Render<Button>().Find("button").ClassName);
        Assert.True(Render<Button>(p => p.Add(x => x.Disabled, true)).Find("button").HasAttribute("disabled"));
    }

    [Fact]
    public void Icon_sprite_and_icon()
    {
        Assert.Equal(Icons.Paths.Count, Render<IconSprite>().FindAll("symbol").Count);
        var i = Render<Icon>(p => p.Add(x => x.Name, "search")).Find("svg");
        Assert.Equal("true", i.GetAttribute("aria-hidden"));
        var labelled = Render<Icon>(p => p.Add(x => x.Name, "search").Add(x => x.Label, "Search")).Find("svg");
        Assert.Equal("img", labelled.GetAttribute("role"));
    }

    [Theory]
    [InlineData(null, null, null, "col")]
    [InlineData("12", "6", null, "col-12 col-md-6")]
    [InlineData("auto", null, 3, "col-auto offset-md-3")]
    [InlineData("true", null, null, "col")]
    public void Grid_column_classes(string? xs, string? md, int? offsetMd, string expected)
    {
        var cut = Render<GridCol>(p => p.Add(x => x.Xs, xs).Add(x => x.Md, md).Add(x => x.OffsetMd, offsetMd));
        Assert.Equal(expected, cut.Find("div").ClassName);
        Assert.Equal("col-12 col-lg-8", Render<GridCol>(p => p.Add(x => x.Spans, new Dictionary<string, int> { ["xs"] = 12, ["lg"] = 8 })).Find("div").ClassName);
        Assert.Equal("row g-4 home", Render<Row>(p => p.Add(x => x.G, 4).Add(x => x.Class, "home")).Find("div").ClassName);
    }

    [Fact]
    public void Panel_has_no_empty_bars()
    {
        var plain = RenderNb<Panel>(p => p.AddChildContent("body"));
        Assert.Empty(plain.FindAll(".panel-header"));
        Assert.Empty(plain.FindAll(".panel-footer"));
        var full = RenderNb<Panel>(p => p.Add(x => x.Variant, "primary").Add(x => x.Surface, 2).Add(x => x.Title, "T").Add(x => x.Icon, "user")
            .Add(x => x.Footer, (RenderFragment)(b => b.AddContent(0, "F"))).AddChildContent("body"));
        Assert.Equal("panel panel-primary surface-2", full.Find("section").ClassName);
        Assert.Equal("F", full.Find(".panel-footer").TextContent);
    }

    [Fact]
    public void Alert_is_dismissible_with_a_translated_label()
    {
        var dismissed = false;
        var cut = RenderIn<Alert>("en", p => p.Add(x => x.Type, "danger").Add(x => x.Title, "Oops").Add(x => x.Dismissible, true).Add(x => x.OnDismiss, () => dismissed = true).AddChildContent("text"));
        Assert.Equal("alert", cut.Find(".alert").GetAttribute("role"));
        Assert.Equal("Dismiss", cut.Find(".alert-close").GetAttribute("aria-label"));
        cut.Find(".alert-close").Click();
        Assert.True(dismissed);
        Assert.Empty(cut.FindAll(".alert"));
    }

    [Fact]
    public void Jumbotron_full_is_the_page_hero()
    {
        var cut = RenderNb<Jumbotron>(p => p.Add(x => x.Full, true).Add(x => x.Variant, "soft").Add(x => x.Title, "Hello").Add(x => x.Eyebrow, "Eyebrow"));
        Assert.Equal("jumbotron jumbotron-soft jumbotron-full", cut.Find("section").ClassName);
        Assert.Equal("Hello", cut.Find(".container-xl h1").TextContent);
        Assert.Equal("Hello", RenderNb<Jumbotron>(p => p.Add(x => x.Title, "Hello")).Find("h2").TextContent);
    }

    [Fact]
    public void Toaster_shows_store_toasts_in_the_design_system_style()
    {
        var cut = RenderNb<Toaster>();
        var store = Get<ToastStore>();
        cut.InvokeAsync(() => store.Show("error", "Failed", ms: 0));
        cut.WaitForAssertion(() => Assert.Equal("toast toast-danger", cut.Find(".toast").ClassName));
        cut.Find(".toast .alert-close").Click();
        Assert.Empty(cut.FindAll(".toast"));
    }

    [Fact]
    public async Task Toasts_disappear_by_themselves()
    {
        var store = Get<ToastStore>();
        store.Show("info", "x", ms: 20);
        Assert.Single(store.Items);
        await Task.Delay(300);
        Assert.Empty(store.Items);
    }

    [Fact]
    public void Spinner_variants()
    {
        Assert.Equal("spinner spinner-lg spinner-accent", Render<Spinner>(p => p.Add(x => x.Size, "lg").Add(x => x.Color, "accent")).Find("span").ClassName);
        Assert.Equal(3, Render<Spinner>(p => p.Add(x => x.Variant, "dots")).FindAll(".dots i").Count);
    }

    [Fact]
    public void Swatch_shows_the_computed_value()
    {
        var cut = Render<Swatch>(p => p.Add(x => x.Token, "primary").Add(x => x.Label, "Primary"));
        Assert.Contains(Get<ThemeVars>()["--primary"].ToUpperInvariant(), cut.Markup);
        Assert.Equal(10, Render<ScaleStrip>(p => p.Add(x => x.Name, "accent")).FindAll("span").Count);
    }

    [Fact]
    public void Charts_use_invariant_numbers_whatever_the_culture()
    {
        var prev = System.Globalization.CultureInfo.CurrentCulture;
        System.Globalization.CultureInfo.CurrentCulture = System.Globalization.CultureInfo.GetCultureInfo("nb-NO");
        try
        {
            var bar = Render<BarChart>(p => p.Add(x => x.Labels, ["J", "F", "M"]).Add(x => x.Label, "Sales").Add(x => x.Series, [new Series("A", "var(--primary)", [12.5, 40, 77.25])]));
            Assert.Equal(3, bar.FindAll("rect").Count);
            Assert.All(bar.FindAll("rect"), r => Assert.DoesNotContain(",", r.GetAttribute("y")));
            var line = Render<LineChart>(p => p.Add(x => x.Values, [1.5, 2.5, 3]).Add(x => x.Label, "Growth"));
            Assert.DoesNotContain(",", line.Find("path").GetAttribute("d"));
            var donut = Render<DonutChart>(p => p.Add(x => x.Parts, [new Part("a", 1, "red"), new Part("b", 2, "blue")]).Add(x => x.Center, "3").Add(x => x.Label, "Plans"));
            Assert.Equal(2, donut.FindAll("circle").Count);
            Assert.DoesNotContain(",", donut.Find("circle").GetAttribute("stroke-dasharray")!.Replace(" ", ""));
        }
        finally { System.Globalization.CultureInfo.CurrentCulture = prev; }
    }

    [Fact]
    public void Kpi_and_progress()
    {
        var kpi = Render<KpiCard>(p => p.Add(x => x.Label, "Users").Add(x => x.Value, "1 284").Add(x => x.Delta, "8 %").Add(x => x.Trend, "down"));
        Assert.Equal("kpi-delta down", kpi.Find(".kpi-delta").ClassName);
        var bar = Render<ProgressBar>(p => p.Add(x => x.Value, 72).Add(x => x.Label, "Used"));
        Assert.Equal("72", bar.Find("[role=progressbar]").GetAttribute("aria-valuenow"));
    }

    [Fact]
    public void Media_card_and_placeholder_art()
    {
        var opened = false;
        var src = Art.Image(Get<ThemeVars>(), 2);
        Assert.StartsWith("data:image/svg+xml,", src);
        var cut = Render<MediaCard>(p => p.Add(x => x.Src, src).Add(x => x.Title, "Fjord").Add(x => x.Variant, "framed").Add(x => x.Ratio, "16/9").Add(x => x.OnOpen, () => opened = true));
        Assert.Equal("media-card media-framed", cut.Find("figure").ClassName);
        Assert.Contains("--ar:16/9", cut.Find("figure").GetAttribute("style"));
        cut.Find(".media-frame").Click();
        Assert.True(opened);
    }

    [Fact]
    public void Font_specimen_shows_every_weight_with_italics()
    {
        var cut = Render<FontSpecimen>(p => p.Add(x => x.Family, "Inter").Add(x => x.Weights, [300, 700]));
        Assert.Equal(4, cut.FindAll(".weights > div").Count);
        Assert.Contains("700 Bold", cut.Markup);
    }
}
