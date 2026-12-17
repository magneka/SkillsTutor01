using System.Net;
using System.Text.Json;
using AngleSharp.Html.Dom;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DesignSystem.Tests;

/// <summary>Integration tests: the real app (routing, views, localization, session, antiforgery) in memory.</summary>
public class PageTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    public static IEnumerable<object[]> RoutesAndLanguages() =>
        from r in Navigation.AllPages.Select(p => p.Path).Prepend("/")
        from l in new[] { "nb-NO", "nn-NO", "en-GB" }
        select new object[] { r, l };

    private HttpClient Client() => factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    private static async Task<IHtmlDocument> Html(HttpResponseMessage res)
    {
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        return T.Parse(await res.Content.ReadAsStringAsync());
    }

    [Theory]
    [MemberData(nameof(RoutesAndLanguages))]
    public async Task Every_page_renders_in_every_language_without_raw_keys(string route, string culture)
    {
        var d = await Html(await Client().GetAsync($"{route}?culture={culture}"));
        Assert.Equal(culture[..2], d.DocumentElement.GetAttribute("lang"));
        Assert.NotNull(d.QuerySelector("main h1, main h2"));
        Assert.NotNull(d.QuerySelector("header.site-header .main-nav"));
        Assert.NotNull(d.QuerySelector("footer.site-footer"));
        Assert.Empty(T.RawKeys(d.Body!.TextContent));
        if (route != "/") Assert.NotNull(d.QuerySelector(".main-nav [aria-current=page]"));
    }

    [Fact]
    public async Task Layout_has_theme_css_in_cascade_order()
    {
        var d = await Html(await Client().GetAsync("/"));
        var css = d.QuerySelectorAll("link[rel=stylesheet]").Select(l => l.GetAttribute("href")!).Where(h => h.StartsWith("/css")).Select(h => h.Split('?')[0]).ToList();
        Assert.Equal("/css/global.css", css[0]);
        Assert.Equal("/css/theme.css", css[^1]);
        Assert.Contains($"--primary:{T.Config.Colors["primary"].ToUpperInvariant()}", d.QuerySelector("#ds-theme")!.TextContent);
        Assert.Equal(T.Config.Header.Indicator, d.Body!.GetAttribute("data-indicator"));
        foreach (var href in css) Assert.Equal(HttpStatusCode.OK, (await Client().GetAsync(href)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Client().GetAsync("/js/app.js")).StatusCode);
    }

    [Fact]
    public async Task Language_is_stored_in_a_cookie()
    {
        var c = Client();
        var res = await c.PostAsync("/language", new FormUrlEncodedContent(new Dictionary<string, string> { ["lang"] = "en", ["returnUrl"] = "/colors" }));
        Assert.Equal(HttpStatusCode.Redirect, res.StatusCode);
        Assert.Equal("/colors", res.Headers.Location!.OriginalString);
        var cookie = res.Headers.GetValues("Set-Cookie").First(h => h.StartsWith("ds-lang="));
        var req = new HttpRequestMessage(HttpMethod.Get, "/colors");
        req.Headers.Add("Cookie", cookie.Split(';')[0]);
        var d = await Html(await c.SendAsync(req));
        Assert.Equal("en", d.DocumentElement.GetAttribute("lang"));
        Assert.Equal("Colours", d.QuerySelector("main h1")!.TextContent);
        // external return URLs are refused
        var evil = await c.PostAsync("/language", new FormUrlEncodedContent(new Dictionary<string, string> { ["lang"] = "en", ["returnUrl"] = "https://evil.example" }));
        Assert.Equal("/", evil.Headers.Location!.OriginalString);
    }

    [Fact]
    public async Task Default_language_is_nb_whatever_the_browser_says()
    {
        var req = new HttpRequestMessage(HttpMethod.Get, "/");
        req.Headers.Add("Accept-Language", "en-US");
        Assert.Equal("nb", (await Html(await Client().SendAsync(req))).DocumentElement.GetAttribute("lang"));
    }

    [Fact]
    public async Task Table_sorts_filters_and_pages_on_the_server()
    {
        var d = await Html(await Client().GetAsync("/table?sort=city:asc&size=50&page=2"));
        Assert.Equal(50, d.QuerySelectorAll(".table-card tbody tr").Length);
        Assert.Equal("ascending", d.QuerySelectorAll(".table-card th")[2].GetAttribute("aria-sort"));
        Assert.Equal("2", d.QuerySelector(".pagination [aria-current=page]")!.TextContent);
        Assert.True(d.QuerySelector(".table-card select[name=size] option[value='50']")!.HasAttribute("selected"));
        var first = await Html(await Client().GetAsync("/table?s=city:asc"));
        Assert.Equal("Arendal", first.QuerySelector(".table-card tbody tr td:nth-child(3)")!.TextContent);
        var en = await Html(await Client().GetAsync("/table?s=city:asc&culture=en-GB"));
        Assert.Equal("Aalborg", en.QuerySelector(".table-card tbody tr td:nth-child(3)")!.TextContent);
        var dept = await Html(await Client().GetAsync("/table?dept=Salg"));
        Assert.All(dept.QuerySelectorAll(".table-card tbody tr td:nth-child(4)"), td => Assert.Equal("Salg", td.TextContent));
        var none = await Html(await Client().GetAsync("/table?q=zzzzzz"));
        Assert.Contains("text-muted", none.QuerySelector(".table-card tbody td")!.ClassName);
    }

    [Fact]
    public async Task Table_restores_the_last_query_from_the_session()
    {
        var c = factory.CreateClient();
        await c.GetAsync("/table?dept=Design&size=100");
        var d = await Html(await c.GetAsync("/table"));
        Assert.Equal(100, d.QuerySelectorAll(".table-card tbody tr").Length);
        Assert.True(d.QuerySelector(".table-card select[name=dept] option[value=Design]")!.HasAttribute("selected"));
    }

    private static async Task<(HttpClient Client, string Token)> Session(WebApplicationFactory<Program> f, string page)
    {
        var c = f.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, HandleCookies = true });
        var d = T.Parse(await (await c.GetAsync(page)).Content.ReadAsStringAsync());
        return (c, d.QuerySelector("main form input[name=__RequestVerificationToken]")!.GetAttribute("value")!);
    }

    private static FormUrlEncodedContent Form(string token, params (string, string)[] fields) =>
        new(fields.Select(f => new KeyValuePair<string, string>(f.Item1, f.Item2)).Append(new("__RequestVerificationToken", token)));

    [Fact]
    public async Task Forms_validate_live_store_the_draft_and_save()
    {
        var (c, token) = await Session(factory, "/forms");
        var start = T.Parse(await (await c.GetAsync("/forms")).Content.ReadAsStringAsync());
        Assert.True(start.QuerySelector("main form [type=submit]:not([formaction])")!.HasAttribute("disabled"));

        var res = await c.PostAsync("/forms/validate", Form(token, ("name", "K"), ("team", "5")));
        var json = JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement;
        Assert.False(json.GetProperty("valid").GetBoolean());
        Assert.Equal("Skriv minst 2 tegn.", json.GetProperty("errors").GetProperty("name").GetString());

        // the draft is still there on the next visit
        var again = T.Parse(await (await c.GetAsync("/forms")).Content.ReadAsStringAsync());
        Assert.Equal("K", again.QuerySelector("main form [name=name]")!.GetAttribute("value"));

        // a failed submit shows every error
        var failed = T.Parse(await (await c.PostAsync("/forms", Form(token, ("name", "K")))).Content.ReadAsStringAsync());
        Assert.NotNull(failed.QuerySelector("[data-form-alert] .alert"));
        Assert.NotNull(failed.QuerySelector("[data-field=email].is-invalid"));

        var ok = await c.PostAsync("/forms", Form(token, ("name", "Kari"), ("email", "kari@example.com"), ("password", "hemmelig1"), ("team", "5"), ("start", "2025-01-01"),
            ("country", "no"), ("members", "Ada Lovelace"), ("members", "Alan Turing"), ("message", "Hei, dette er en melding."), ("contact", "email"), ("terms", "yes")));
        Assert.Equal(HttpStatusCode.Redirect, ok.StatusCode);
        var saved = T.Parse(await (await c.GetAsync("/forms")).Content.ReadAsStringAsync());
        Assert.Contains("toast-success", saved.QuerySelector(".toast-stack .toast")!.ClassName);
        Assert.Equal(["Ada Lovelace", "Alan Turing"], saved.QuerySelectorAll("[data-field=members] input[type=hidden]").Select(i => i.GetAttribute("value")));
        Assert.False(saved.QuerySelector("main form [type=submit]:not([formaction])")!.HasAttribute("disabled"));

        // reset → initial values, cancel → last saved values
        await c.PostAsync("/forms/validate", Form(token, ("name", "Changed")));
        await c.PostAsync("/forms/cancel", Form(token));
        Assert.Equal("Kari", T.Parse(await (await c.GetAsync("/forms")).Content.ReadAsStringAsync()).QuerySelector("main form [name=name]")!.GetAttribute("value"));
        await c.PostAsync("/forms/reset", Form(token));
        Assert.Equal("", T.Parse(await (await c.GetAsync("/forms")).Content.ReadAsStringAsync()).QuerySelector("main form [name=name]")!.GetAttribute("value") ?? "");
    }

    [Fact]
    public async Task Posts_without_antiforgery_token_are_rejected()
    {
        var res = await Client().PostAsync("/forms/validate", new FormUrlEncodedContent(new Dictionary<string, string> { ["name"] = "x" }));
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Invite_modal_reopens_with_errors_and_saves()
    {
        var (c, token) = await Session(factory, "/modals");
        var bad = T.Parse(await (await c.PostAsync("/modals/invite", Form(token, ("name", "O")))).Content.ReadAsStringAsync());
        Assert.True(bad.QuerySelector("#dlg-invite")!.HasAttribute("data-open-on-load"));
        Assert.NotNull(bad.QuerySelector("#dlg-invite [data-field=role].is-invalid"));
        var ok = await c.PostAsync("/modals/invite", Form(token, ("name", "Ola"), ("email", "ola@example.com"), ("role", "admin")));
        Assert.Equal(HttpStatusCode.Redirect, ok.StatusCode);
    }

    [Fact]
    public async Task Table_reload_toasts_success_or_failure()
    {
        var (c, token) = await Session(factory, "/table");
        var res = await c.PostAsync("/table/reload", Form(token, ("fail", "true"), ("returnUrl", "/table?page=3")));
        Assert.Equal("/table?page=3", res.Headers.Location!.OriginalString);
        var d = T.Parse(await (await c.GetAsync("/table?page=3")).Content.ReadAsStringAsync());
        Assert.Contains("HTTP 503", d.QuerySelector(".toast-stack .toast-danger")!.TextContent);
    }

    [Fact]
    public async Task Board_moves_cards_on_the_server_and_keeps_them_in_the_session()
    {
        var (c, token) = await Session(factory, "/board");
        var d = await Html(await c.GetAsync("/board"));
        Assert.Equal(5, d.QuerySelectorAll(".board-lane").Length);
        Assert.Equal("Ada Lovelace, Å gjøre", d.QuerySelector(".board-card[data-id='DS-101']")!.ParentElement!.GetAttribute("aria-label"));
        Assert.Equal("4 / maks 3, over grensen", d.QuerySelector(".board-col-head.is-over-limit .board-count")!.TextContent);

        // a fetch move returns the re-rendered board; dropping in another lane changes the assignee
        var req = new HttpRequestMessage(HttpMethod.Post, "/board/move") { Content = Form(token, ("id", "DS-101"), ("status", "review"), ("lane", "Grace Hopper"), ("snapshot", "true")) };
        req.Headers.Add("X-Requested-With", "fetch");
        var part = await Html(await c.SendAsync(req));
        Assert.Null(part.QuerySelector("header.site-header"));
        Assert.Equal("Grace Hopper, Til gjennomgang", part.QuerySelector(".board-card[data-id='DS-101']")!.ParentElement!.GetAttribute("aria-label"));
        // without JS: post + redirect; the move is still there on the next visit
        var res = await c.PostAsync("/board/move", Form(token, ("id", "DS-101"), ("status", "done")));
        Assert.Equal(HttpStatusCode.Redirect, res.StatusCode);
        Assert.Equal("Grace Hopper, Ferdig", (await Html(await c.GetAsync("/board"))).QuerySelector(".board-card[data-id='DS-101']")!.ParentElement!.GetAttribute("aria-label"));
        // Esc: back to before the keyboard move started
        await c.PostAsync("/board/cancel", Form(token));
        Assert.Equal("Ada Lovelace, Å gjøre", (await Html(await c.GetAsync("/board"))).QuerySelector(".board-card[data-id='DS-101']")!.ParentElement!.GetAttribute("aria-label"));

        // lanes collapse (one, all), group by and filter through the query
        await c.PostAsync("/board/lane", Form(token, ("lane", "")));
        d = await Html(await c.GetAsync("/board"));
        Assert.Equal("false", d.QuerySelector(".board-lane:last-child .board-lane-head button")!.GetAttribute("aria-expanded"));
        await c.PostAsync("/board/collapse", Form(token, ("all", "true")));
        d = await Html(await c.GetAsync("/board"));
        Assert.All(d.QuerySelectorAll(".board-lane-head button"), b => Assert.Equal("false", b.GetAttribute("aria-expanded")));
        Assert.Equal("Åpne alle", d.QuerySelector("[data-board-collapse]")!.TextContent);
        d = await Html(await c.GetAsync("/board?group=priority&q=kasse"));
        Assert.Equal(["Høyest", "Høy", "Middels"], d.QuerySelectorAll(".board-lane").Select(l => l.GetAttribute("aria-label")));
        Assert.All(d.QuerySelectorAll(".board-lane-head button"), b => Assert.Equal("true", b.GetAttribute("aria-expanded")));
        Assert.Equal("4 saker", d.QuerySelector("[data-board-count]")!.TextContent);
        Assert.Equal("kasse", (await Html(await c.GetAsync("/board"))).QuerySelector(".board-toolbar input[name=q]")!.GetAttribute("value"));
        Assert.Equal("12 saker", (await Html(await c.GetAsync("/board?q="))).QuerySelector("[data-board-count]")!.TextContent);
        // posts need the antiforgery token
        Assert.Equal(HttpStatusCode.BadRequest, (await c.PostAsync("/board/move", new FormUrlEncodedContent(new Dictionary<string, string> { ["id"] = "DS-101", ["status"] = "done" }))).StatusCode);
    }

    [Fact]
    public async Task Unknown_paths_show_the_home_page()
    {
        var d = await Html(await Client().GetAsync("/does/not/exist"));
        Assert.NotNull(d.QuerySelector(".jumbotron-full h1"));
        // …but missing static files are a real 404, not the home page
        Assert.Equal(HttpStatusCode.NotFound, (await Client().GetAsync("/css/missing.css")).StatusCode);
    }
}
