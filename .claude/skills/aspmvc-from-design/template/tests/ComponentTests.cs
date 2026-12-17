using DesignSystem.Components;
using DesignSystem.Components.Board;
using DesignSystem.Components.Buttons;
using DesignSystem.Components.Colors;
using DesignSystem.Components.Dashboard;
using DesignSystem.Components.Footer;
using DesignSystem.Components.Forms;
using DesignSystem.Components.Grid;
using DesignSystem.Components.Header;
using DesignSystem.Components.Icon;
using DesignSystem.Components.Media;
using DesignSystem.Components.Modal;
using DesignSystem.Components.Panels;
using DesignSystem.Components.Spinner;
using DesignSystem.Components.Table;
using DesignSystem.Components.Tabs;
using DesignSystem.Components.Typography;
using DesignSystem.Stores.Table;

namespace DesignSystem.Tests;

/// <summary>Render tests: every component family produces the design system's markup and classes.</summary>
public class ComponentTests
{
    [Fact]
    public async Task Button_maps_props_to_design_system_classes()
    {
        var html = await T.Render(new ButtonTagHelper { Variant = "danger", Appearance = "outline", Size = "sm", Icon = "trash", IconOnly = true, Tooltip = "Delete" }, "ds-button", new { aria_label = "Delete" });
        var b = T.Parse(html).QuerySelector("button")!;
        Assert.Equal("btn btn-danger btn-outline btn-sm btn-icon", b.ClassName);
        Assert.Equal("button", b.GetAttribute("type"));
        Assert.Equal("Delete", b.GetAttribute("data-tip"));
        Assert.Equal("Delete", b.GetAttribute("aria-label"));
        Assert.NotNull(b.QuerySelector("use[href='#i-trash']"));
    }

    [Fact]
    public async Task Button_link_loading_and_extra_classes()
    {
        var a = T.Parse(await T.Render(new ButtonTagHelper { Href = "/colors", Block = true }, "ds-button", new { @class = "mt-4" }, "Go")).QuerySelector("a")!;
        Assert.Equal("/colors", a.GetAttribute("href"));
        Assert.Equal("btn btn-block mt-4", a.ClassName);
        var busy = T.Parse(await T.Render(new ButtonTagHelper { Loading = true, Disabled = true }, "ds-button")).QuerySelector("button")!;
        Assert.Contains("is-loading", busy.ClassName);
        Assert.Equal("true", busy.GetAttribute("aria-busy"));
        Assert.True(busy.HasAttribute("disabled"));
    }

    [Fact]
    public void Grid_classes()
    {
        Assert.Equal("col-12 col-md-6 offset-md-3", ColTagHelper.ClassName(new Dictionary<string, string?> { ["xs"] = "12", ["md"] = "6" }, new Dictionary<string, int?> { ["md"] = 3 }));
        Assert.Equal("col", ColTagHelper.ClassName(new Dictionary<string, string?>()));
        Assert.Equal("col-auto col-lg", ColTagHelper.ClassName(new Dictionary<string, string?> { ["xs"] = "auto", ["lg"] = "true" }));
        Assert.Equal("row g-4 gx-5", RowTagHelper.ClassName(4, 5));
    }

    [Fact]
    public async Task Col_takes_spans_from_data()
    {
        var html = await T.Render(new ColTagHelper { Spans = new Dictionary<string, string> { ["xs"] = "6", ["lg"] = "3" } }, "ds-col");
        Assert.Equal("col-6 col-lg-3", T.Parse(html).QuerySelector("div")!.ClassName);
    }

    [Fact]
    public async Task Panel_with_title_icon_footer_slot_and_surface()
    {
        var html = await T.Render(new PanelTagHelper { Variant = "primary", Title = "Profile", Icon = "user", Surface = 2 }, "ds-panel", child: "<p>Body</p>",
            children: ctx => ((Slots)ctx.Items[typeof(Slots)])["footer"] = "<b>F</b>");
        var p = T.Parse(html).QuerySelector("section")!;
        Assert.Equal("panel panel-primary surface-2", p.ClassName);
        Assert.Equal("Profile", p.QuerySelector(".panel-header")!.TextContent);
        Assert.Equal("<b>F</b>", p.QuerySelector(".panel-footer")!.InnerHtml);
        Assert.Equal("<p>Body</p>", p.QuerySelector(".panel-body")!.InnerHtml);
    }

    [Fact]
    public async Task Panel_without_title_or_footer_has_no_empty_bars()
    {
        var p = T.Parse(await T.Render(new PanelTagHelper { Title = "", Footer = "" }, "ds-panel", child: "x")).QuerySelector("section")!;
        Assert.Null(p.QuerySelector(".panel-header"));
        Assert.Null(p.QuerySelector(".panel-footer"));
    }

    [Fact]
    public async Task Alert_is_dismissible_with_a_translated_label()
    {
        var a = T.Parse(await T.Render(new AlertTagHelper(T.Text("en")) { Type = "danger", Title = "Error", Dismissible = true }, "ds-alert", child: "Oops")).QuerySelector(".alert")!;
        Assert.Equal("alert alert-danger", a.ClassName);
        Assert.Equal("alert", a.GetAttribute("role"));
        Assert.Equal("Dismiss", a.QuerySelector(".alert-close")!.GetAttribute("aria-label"));
    }

    [Fact]
    public async Task Jumbotron_full_has_h1_and_actions()
    {
        var j = T.Parse(await T.Render(new JumbotronTagHelper { Full = true, Variant = "soft", Title = "Hi", Eyebrow = "DS" }, "ds-jumbotron", child: "Text",
            children: ctx => ((Slots)ctx.Items[typeof(Slots)])["actions"] = "<a>Go</a>")).QuerySelector("section")!;
        Assert.Equal("jumbotron jumbotron-soft jumbotron-full", j.ClassName);
        Assert.Equal("Hi", j.QuerySelector(".container-xl h1")!.TextContent);
        Assert.NotNull(j.QuerySelector(".demo-row a"));
    }

    [Fact]
    public async Task Tabs_render_aria_roles_and_skip_disabled_as_default()
    {
        var html = await T.Render(new TabsTagHelper { Label = "Demo", Variant = "pills" }, "ds-tabs", children: ctx =>
        {
            var tab = new TabTagHelper();
            foreach (var (id, dis) in new[] { ("off", true), ("a", false), ("b", false) })
            {
                var tc = new Microsoft.AspNetCore.Razor.TagHelpers.TagHelperContext("ds-tab", [], ctx.Items, id);
                var to = new Microsoft.AspNetCore.Razor.TagHelpers.TagHelperOutput("ds-tab", [], (_, _) => Task.FromResult<Microsoft.AspNetCore.Razor.TagHelpers.TagHelperContent>(new Microsoft.AspNetCore.Razor.TagHelpers.DefaultTagHelperContent().SetHtmlContent($"<p>{id}</p>")));
                new TabTagHelper { Id = id, Label = id.ToUpper(), Disabled = dis }.ProcessAsync(tc, to).Wait();
            }
        });
        var d = T.Parse(html);
        Assert.Equal("tabs tabs-pills", d.QuerySelector("[data-tabs]")!.ClassName);
        var tabs = d.QuerySelectorAll("[role=tab]");
        Assert.Equal(3, tabs.Length);
        Assert.Equal("true", tabs[0].GetAttribute("aria-disabled"));
        Assert.Equal("true", tabs[1].GetAttribute("aria-selected"));
        Assert.Equal("0", tabs[1].GetAttribute("tabindex"));
        var panels = d.QuerySelectorAll("[role=tabpanel]");
        Assert.False(panels[1].HasAttribute("hidden"));
        Assert.True(panels[2].HasAttribute("hidden"));
        Assert.Equal(tabs[2].GetAttribute("aria-controls"), panels[2].Id);
    }

    [Fact]
    public async Task Text_field_has_label_help_error_and_aria()
    {
        var html = await T.Render(new TextFieldTagHelper { Name = "email", Type = "email", Label = "Email", Help = "Help", Error = "Bad", Required = true, Value = "x" }, "ds-text-field", new { autocomplete = "email" });
        var d = T.Parse(html);
        var w = d.QuerySelector(".field")!;
        Assert.Equal("field is-invalid", w.ClassName);
        var input = d.QuerySelector("input")!;
        Assert.Equal("f-email", input.Id);
        Assert.Equal("email", input.GetAttribute("autocomplete"));
        Assert.Equal("true", input.GetAttribute("aria-invalid"));
        Assert.Equal("f-email-h f-email-e", input.GetAttribute("aria-describedby"));
        Assert.Equal("f-email", d.QuerySelector("label")!.GetAttribute("for"));
        Assert.NotNull(d.QuerySelector("label .req"));
        Assert.Equal("Bad", d.QuerySelector(".field-error[role=alert]")!.TextContent);
        Assert.Null(w.GetAttribute("autocomplete"));
    }

    [Fact]
    public async Task Select_and_choice_group_mark_the_chosen_values()
    {
        var opts = new[] { new Option("no", "Norway"), new Option("se", "Sweden") };
        var sel = T.Parse(await T.Render(new SelectFieldTagHelper { Name = "c", Label = "C", Placeholder = "Choose…", Options = opts, Value = "se" }, "ds-select-field"));
        Assert.Equal(3, sel.QuerySelectorAll("option").Length);
        Assert.Equal("se", sel.QuerySelector("option[selected]")!.GetAttribute("value"));
        var sw = T.Parse(await T.Render(new ChoiceGroupTagHelper { Type = "switch", Name = "p", Legend = "Prefs", Options = opts, Values = ["no"], Disabled = true }, "ds-choice-group"));
        Assert.Equal("switch", sw.QuerySelector("input")!.GetAttribute("role"));
        Assert.True(sw.QuerySelector("input[value=no]")!.HasAttribute("checked"));
        Assert.True(sw.QuerySelector("fieldset")!.HasAttribute("disabled"));
        Assert.Equal("check switch", sw.QuerySelector("label")!.ClassName);
    }

    [Fact]
    public async Task Dual_list_renders_both_lists_hidden_inputs_and_texts()
    {
        var opts = new[] { new Option("a", "Ada"), new Option("b", "Bob", Locked: true), new Option("c", "Cy", Disabled: true) };
        var d = T.Parse(await T.Render(new DualListTagHelper(T.Text("en")) { Name = "m", Label = "Members", Options = opts, Value = ["b"], Ordered = true, Required = true }, "ds-dual-list"));
        Assert.Equal(["Ada", "Cy"], d.QuerySelectorAll(".dl-a [role=option]").Select(li => li.TextContent));
        Assert.Equal(["Bob"], d.QuerySelectorAll(".dl-b [role=option]").Select(li => li.TextContent));
        Assert.True(d.QuerySelector(".dl-b [data-value=b]")!.HasAttribute("data-fixed"));
        Assert.Equal(["b"], d.QuerySelectorAll("input[type=hidden][name=m]").Select(i => i.GetAttribute("value")));
        Assert.Equal(6, d.QuerySelectorAll("[data-dl]").Length);
        Assert.Equal("Available", d.QuerySelector(".dl-a .dl-head span")!.TextContent);
        Assert.Contains("movedOther", d.QuerySelector("[data-dual-list]")!.GetAttribute("data-i18n"));
    }

    [Fact]
    public async Task Form_alert_counts_errors()
    {
        var t = T.Text("en");
        Assert.Contains("2 fields need your attention.", await T.Render(new FormAlertTagHelper(t) { Count = 2 }, "ds-form-alert"));
        var empty = T.Parse(await T.Render(new FormAlertTagHelper(t) { Count = 0 }, "ds-form-alert")).QuerySelector("[data-form-alert]")!;
        Assert.Empty(empty.InnerHtml);
        Assert.Equal("{n} fields need your attention.", empty.GetAttribute("data-other"));
    }

    [Fact]
    public async Task Data_table_is_a_get_form_with_sorting_and_paging()
    {
        var store = new TableStore(T.Config);
        var view = store.View(new TableQuery(SortKey: "name", Page: 2), new("en-GB"));
        var model = new DataTableModel([new("id", "No.", "right"), new("name", "Name")], view.Rows.Select(r => new DataRow(r.Id, [r.Id.ToString(), r.Name])).ToList(),
            view.Total, view.Page, view.PageCount, view.Query, [10, 50, 100], "People", "/table");
        var d = T.Parse(await T.Render(new DataTableTagHelper(T.Text("en")) { Model = model }, "ds-data-table"));
        var form = d.QuerySelector("form.table-card")!;
        Assert.Equal("get", form.GetAttribute("method"));
        Assert.Equal(10, d.QuerySelectorAll("tbody tr").Length);
        Assert.Equal("ascending", d.QuerySelectorAll("th")[1].GetAttribute("aria-sort"));
        Assert.Equal("name:desc", d.QuerySelectorAll("th .sort-btn")[1].GetAttribute("value"));
        Assert.Equal("id:asc", d.QuerySelectorAll("th .sort-btn")[0].GetAttribute("value"));
        Assert.Equal("page", d.QuerySelector("[aria-current=page]")!.GetAttribute("aria-current"));
        Assert.Equal("2", d.QuerySelector(".pagination [aria-current=page]")!.TextContent);
        Assert.Equal("11–20 of 10000", d.QuerySelector(".table-footer span")!.TextContent);
        Assert.Equal("right", d.QuerySelector("td")!.GetAttribute("style")!.Split(':')[1]);
    }

    [Fact]
    public async Task Simple_table_and_spinner()
    {
        var d = T.Parse(await T.Render(new SimpleTableTagHelper { Variant = "table-sm", Caption = "C", Head = ["A", "B"], Rows = [["1", new Microsoft.AspNetCore.Html.HtmlString("<b>2</b>")]] }, "ds-simple-table"));
        Assert.Equal("table table-sm", d.QuerySelector("table")!.ClassName);
        Assert.Equal("B", d.QuerySelectorAll("td")[1].GetAttribute("data-label"));
        Assert.NotNull(d.QuerySelector("td b"));
        Assert.Equal("spinner spinner-lg spinner-accent", T.Parse(SpinnerTagHelper.Markup("lg", "accent")).QuerySelector("span")!.ClassName);
        Assert.Equal(3, T.Parse(SpinnerTagHelper.Markup(variant: "dots")).QuerySelectorAll(".dots i").Length);
    }

    [Fact]
    public async Task Modal_and_confirm_dialog()
    {
        var t = T.Text("en");
        var m = T.Parse(await T.Render(new ModalTagHelper(t) { Id = "x", Title = "Title", Size = "lg", Open = true }, "ds-modal", child: "Body",
            children: ctx => ((Slots)ctx.Items[typeof(Slots)])["footer"] = "<button>OK</button>")).QuerySelector("dialog")!;
        Assert.Equal("modal modal-lg", m.ClassName);
        Assert.True(m.HasAttribute("data-open-on-load"));
        Assert.Equal("Close", m.QuerySelector("[data-modal-close=close]")!.GetAttribute("aria-label"));
        Assert.NotNull(m.QuerySelector(".modal-footer button"));
        var alert = T.Parse(await T.Render(new ConfirmDialogTagHelper(t) { Id = "a", Title = "T", Message = "M", Kind = "info", Alert = true }, "ds-confirm-dialog"));
        Assert.Single(alert.QuerySelectorAll(".modal-footer button"));
        var confirm = T.Parse(await T.Render(new ConfirmDialogTagHelper(t) { Id = "c", Title = "T", Message = "M", Kind = "danger", ConfirmResult = "delete", ConfirmLabel = "Delete" }, "ds-confirm-dialog"));
        Assert.Equal(["cancel", "delete"], confirm.QuerySelectorAll(".modal-footer button").Select(b => b.GetAttribute("data-modal-close")));
        Assert.Contains("btn-danger", confirm.QuerySelectorAll(".modal-footer button")[1].ClassName);
    }

    [Fact]
    public async Task Colours_typography_and_icons()
    {
        var sw = T.Parse(await T.Render(new SwatchTagHelper(T.Theme) { Token = "primary", Label = "Primary" }, "ds-swatch"));
        Assert.Equal(T.Config.Colors["primary"].ToUpperInvariant(), sw.QuerySelectorAll("code")[1].TextContent);
        Assert.Equal(10, T.Parse(await T.Render(new ScaleStripTagHelper { Name = "accent" }, "ds-scale-strip")).QuerySelectorAll("span").Length);
        var font = T.Parse(await T.Render(new FontSpecimenTagHelper { Family = "Inter", Role = "Body", Weights = [300, 700] }, "ds-font-specimen"));
        Assert.Equal(4, font.QuerySelectorAll(".weights > div").Length);
        Assert.Equal(Icons.All.Count, T.Parse(Icons.Sprite()).QuerySelectorAll("symbol").Length);
        Assert.Contains("aria-label=\"Search\"", Icons.Svg("search", "Search"));
    }

    [Fact]
    public async Task Charts_use_invariant_numbers()
    {
        var prev = System.Globalization.CultureInfo.CurrentCulture;
        System.Globalization.CultureInfo.CurrentCulture = new("nb-NO");
        try
        {
            var bar = await T.Render(new BarChartTagHelper { Label = "Sales", Labels = ["J", "F"], Series = [new("A", "var(--primary)", [10.5, 20])] }, "ds-bar-chart");
            Assert.DoesNotMatch(@"\d,\d", T.Parse(bar).QuerySelector("svg")!.InnerHtml.Replace("<title>A J: 10,5</title>", ""));
            Assert.Equal(2, T.Parse(bar).QuerySelectorAll("rect").Length);
            var donut = T.Parse(await T.Render(new DonutChartTagHelper { Label = "Plans", Parts = [new("A", 1, "red"), new("B", 3, "blue")], Center = "4", Sub = "users" }, "ds-donut-chart"));
            Assert.Equal(2, donut.QuerySelectorAll("circle").Length);
            Assert.Equal(12, T.Parse(await T.Render(new LineChartTagHelper { Label = "G", Values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }, "ds-line-chart")).QuerySelectorAll("circle").Length);
            var kpi = T.Parse(await T.Render(new KpiCardTagHelper { Label = "Users", Value = "1 284", Delta = "8 %", Trend = "down", Icon = "user" }, "ds-kpi-card"));
            Assert.Equal("kpi-delta down", kpi.QuerySelector(".kpi-delta")!.ClassName);
        }
        finally { System.Globalization.CultureInfo.CurrentCulture = prev; }
    }

    [Fact]
    public async Task Media_card_lightbox_and_menu()
    {
        var card = T.Parse(await T.Render(new MediaCardTagHelper { Src = Art.Image(T.Theme, 0), Title = "Feature", Caption = "Wide", Ratio = "16/9", Variant = "framed" }, "ds-media-card"));
        Assert.Equal("media-card media-framed", card.QuerySelector("figure")!.ClassName);
        Assert.Equal("--ar:16/9", card.QuerySelector("figure")!.GetAttribute("style"));
        Assert.StartsWith("data:image/svg+xml,", card.QuerySelector("img")!.GetAttribute("src"));
        Assert.Equal(3, T.Parse(await T.Render(new LightboxTagHelper(), "ds-lightbox")).QuerySelectorAll("[data-lb]").Length);
        var menu = T.Parse(await T.Render(new ContextMenuTagHelper { Items = [new("open", "Open", "external"), new("copy", "Copy")] }, "ds-context-menu"));
        Assert.Equal(2, menu.QuerySelectorAll("[role=menuitem]").Length);
    }

    [Fact]
    public async Task Board_renders_columns_lanes_cards_and_wip_limits()
    {
        var nb = new System.Globalization.CultureInfo("nb-NO");
        BoardColumn[] cols = [new("todo", "Å gjøre"), new("progress", "Pågår", 1), new("done", "Ferdig")];
        BoardItem[] items =
        [
            new(new("K-1", "progress", "bug", "highest", "Åse Ås", "checkout", 3, ["ux"]), "Første", "Kasse"),
            new(new("K-2", "progress", "story", "low", "Arne Berg"), "Andre"),
            new(new("K-3", "done", "task"), "Tredje"),
        ];
        BoardViewModel Model(string group = "assignee", string filter = "", string[]? collapsed = null) => new(cols, items, group, collapsed ?? [], filter, nb, "/board");
        var d = T.Parse(await T.Render(new BoardTagHelper(T.Text("nb")) { Model = Model() }, "ds-board"));
        var board = d.QuerySelector("div.board[data-board]")!;
        Assert.Equal("--cols:3", board.QuerySelector(".board-inner")!.GetAttribute("style"));
        // heads: count of all cards, the column over its limit is red with " / maks 1"
        var over = board.QuerySelector(".board-col-head.is-over-limit")!;
        Assert.Equal("Pågår", over.QuerySelector("span")!.TextContent);
        Assert.Equal("2 / maks 1, over grensen", over.QuerySelector(".board-count")!.TextContent);
        // lanes: Arne before Åse (nb collation), unassigned last; each with an avatar and a count
        Assert.Equal(["Arne Berg", "Åse Ås", "Ikke tildelt"], board.QuerySelectorAll(".board-lane").Select(l => l.GetAttribute("aria-label")));
        Assert.Equal("1 sak", board.QuerySelector(".board-lane-count")!.TextContent);
        Assert.Equal("3 saker", board.QuerySelector("[data-board-count]")!.TextContent);
        Assert.NotNull(board.QuerySelector(".board-lane-head .avatar[style*='--av:var(--']"));
        Assert.NotNull(board.QuerySelector(".board-lane:last-child .board-lane-head .avatar-empty"));
        var btn = board.QuerySelector(".board-lane-head button")!;
        Assert.Equal(("true", "board-l0", "submit", ""), (btn.GetAttribute("aria-expanded"), btn.GetAttribute("aria-controls"), btn.GetAttribute("type"), btn.GetAttribute("value") == "Arne Berg" ? "" : "x"));
        // cards: type, key, epic, labels, points, priority, avatar; the last column is "done"
        var card = board.QuerySelector(".board-card[data-id='K-1']")!;
        Assert.Equal("Åse Ås, Pågår", card.ParentElement!.GetAttribute("aria-label"));
        Assert.Equal(("0", "true", "board-help"), (card.GetAttribute("tabindex"), card.GetAttribute("draggable"), card.GetAttribute("aria-describedby")));
        Assert.Equal("Første", card.QuerySelector(".board-card-title")!.TextContent);
        Assert.Equal("Epos: Kasse", card.QuerySelector(".epic-tag")!.TextContent);
        Assert.Equal("ux", card.QuerySelector(".board-card-tags .badge")!.TextContent);
        Assert.NotNull(card.QuerySelector(".issue-type.type-bug use[href='#i-bug']"));
        Assert.Equal("K-1", card.QuerySelector(".board-key")!.TextContent);
        Assert.Equal("Poeng: 3", card.QuerySelector(".board-points")!.TextContent);
        Assert.NotNull(card.QuerySelector(".priority.priority-highest use[href='#i-chevrons']"));
        Assert.Equal("Åse Ås", card.QuerySelector(".avatar")!.GetAttribute("title"));
        Assert.Contains("is-done", board.QuerySelector(".board-card[data-id='K-3']")!.ClassName);
        // details template with "move to" buttons for the other columns, texts for board.js
        var tpl = (AngleSharp.Html.Dom.IHtmlTemplateElement)board.QuerySelector("template[data-card='K-1']")!;
        Assert.Equal("K-1: Første", tpl.GetAttribute("data-title"));
        Assert.Equal(["todo", "done"], tpl.Content.QuerySelectorAll("[data-move-to]").Select(b => b.GetAttribute("data-move-to")));
        Assert.Equal("{col}{lane}, plass {n} av {total}", board.GetAttribute("data-t-position"));
        Assert.NotNull(board.QuerySelector("dialog.modal[data-modal] .modal-footer"));

        // collapsed lanes, priority lanes highest first, filter, no grouping
        var c = T.Parse(await T.Render(new BoardTagHelper(T.Text("nb")) { Model = Model(collapsed: ["Arne Berg"]) }, "ds-board"));
        Assert.Equal("false", c.QuerySelector(".board-lane-head button")!.GetAttribute("aria-expanded"));
        Assert.True(c.QuerySelector("#board-l0")!.HasAttribute("hidden"));
        var p = T.Parse(await T.Render(new BoardTagHelper(T.Text("en")) { Model = Model("priority") }, "ds-board"));
        Assert.Equal(["Highest", "Low", "No priority"], p.QuerySelectorAll(".board-lane").Select(l => l.GetAttribute("aria-label")));
        var f = T.Parse(await T.Render(new BoardTagHelper(T.Text("en")) { Model = Model(filter: "kasse") }, "ds-board"));
        Assert.Equal(["K-1"], f.QuerySelectorAll(".board-card").Select(x => x.GetAttribute("data-id")));
        Assert.Single(f.QuerySelectorAll(".board-lane"));
        Assert.NotNull(T.Parse(await T.Render(new BoardTagHelper(T.Text("en")) { Model = Model(filter: "zzz") }, "ds-board")).QuerySelector(".board-empty"));
        var none = T.Parse(await T.Render(new BoardTagHelper(T.Text("en")) { Model = Model("") }, "ds-board"));
        Assert.Null(none.QuerySelector(".board-lane-head"));
        Assert.Equal("All issues", none.QuerySelector(".board-lane")!.GetAttribute("aria-label"));
        Assert.True(none.QuerySelector("[data-board-collapse]")!.HasAttribute("disabled"));
    }

    [Fact]
    public async Task Top_menu_marks_the_current_page_and_group()
    {
        var d = T.Parse(await T.Render(new TopMenuTagHelper(T.Config, T.Text("en")) { CurrentPath = "/forms" }, "ds-top-menu"));
        Assert.Equal("Forms", d.QuerySelector(".sub-menu a[aria-current=page]")!.TextContent);
        Assert.StartsWith("Components", d.QuerySelector(".has-sub > .nav-link[aria-current=page]")!.TextContent);
        Assert.Equal(3, d.QuerySelectorAll(".has-sub").Length);
        Assert.Equal("en", d.QuerySelector(".lang-switch option[selected]")!.GetAttribute("value"));
        Assert.Equal("/forms", d.QuerySelector(".lang-switch input[name=returnUrl]")!.GetAttribute("value"));
        Assert.NotNull(d.QuerySelector(".nav-toggle[aria-controls=main-nav]"));
    }

    [Fact]
    public async Task Footer_uses_the_site_menu_and_brand()
    {
        var d = T.Parse(await T.Render(new FooterTagHelper(T.Config, T.Text("en")) { Year = 2030 }, "ds-footer"));
        Assert.Contains($"© 2030 {T.Config.Brand.Name}", d.QuerySelector(".footer-bottom")!.TextContent);
        Assert.Equal(T.Config.Brand.Tagline, d.QuerySelector("p.mt-3")!.TextContent);
    }
}
