# {{NAME}} design system (ASP.NET Core MVC)

Generated from `{{SOURCE}}` by the aspmvc-from-design skill. .NET 10, Razor views, tag helpers, vanilla JS.

- `dotnet watch --project src` – start with hot reload (http://localhost:5080)
- `dotnet test` – unit, component and page tests (xUnit)
- `dotnet build` – compile C# and every Razor view
- VS Code: F5 ("Debug app") – needs the C# Dev Kit extension

Change colours, fonts, corner radius, table page sizes and languages in **src/design.config.json** (restart to apply).
Texts: `src/I18n/locales/*.json` (shared) and `src/Features/<Page>/{nb,nn,en}.json` (per page).
Brand-only CSS: `src/wwwroot/css/theme.css`. App layout: `src/wwwroot/css/app.css`.

## Developer guide

### Where things live

| What | Where |
|---|---|
| Menu (groups, order, paths) | `src/Navigation.cs` – `Nav` (and `AllPages`, the flat list used by the home page and the tests) |
| Routes (URL → action) | Attribute routes on each controller: `[Route("/forms")]` + `[HttpGet("")]`, or `[HttpGet("/dashboard")]`. There is no route table. |
| App shell (header, footer, toasts, overlay) | `src/Features/Shared/_Layout.cshtml` |
| Pages (feature folders) | `src/Features/<Name>/` – `<Name>Controller.cs` (logic), `Index.cshtml` (view), `nb/nn/en.json` (texts), plus any form or model classes (e.g. `Forms/ProfileForm.cs`) |
| Usings and tag helpers for every view | `src/Features/_ViewImports.cshtml` (also injects `Text`, `Config`, `Theme`) |
| Reusable components (tag helpers) | `src/Components/<Name>/<Name>.cs` – `<ds-button>`, `<ds-panel>`, `<ds-data-table>`, … |
| Browser behaviour (progressive enhancement) | `src/wwwroot/js/components/<name>.js`, started from `src/wwwroot/js/app.js` |
| Server state | `src/Stores/<Feature>/` – `TableStore` (singleton, shared by everyone), `FormStore` and `BoardStore` (per visitor, in the session) |
| Form state + validation | `src/Stores/Forms/FormStore.cs` (`FormDefinition`, `FormValues`, `FormState`, `ErrorMsg`) and `src/Infrastructure/LiveValidation.cs` |
| Toasts after a POST | `src/Infrastructure/Toasts.cs` – `TempData.Toast(type, text)` |
| Services (DI) | `src/Program.cs` |
| Shared texts (menu, buttons, validation) | `src/I18n/locales/{nb,nn,en}.json` (namespace `common`) |
| Brand (colours, fonts, radius, languages, table sizes) | `src/design.config.json` → `src/Config/DesignConfig.cs` |

How a request flows: **URL** → attribute route on `<Name>Controller` → action reads a store or service (injected in the constructor) and builds a view model → `View(model)` renders `Features/<Name>/Index.cshtml` → the view gets texts with `Text.Page("<name>")` and renders tag helpers from `src/Components`. Changes are POSTs that save, set a toast and redirect back (post/redirect/get).

Rule of thumb: the controller (and the feature's C# classes) holds the logic. The `.cshtml` only renders. Everything works without JavaScript; the JS modules only make it nicer.

### Add a new page

Example: an **Invoices** page at `/invoices`, shown in the *Content* menu group. Use the key `invoices` everywhere. The folder name `Invoices` becomes the text namespace `invoices` (first letter lower-cased), and the menu, the home page and the tests look the page up by that key, so they must match.

**1. Create the feature folder** `src/Features/Invoices/`

`nb.json`, `nn.json`, `en.json` must have the same keys (a test fails otherwise). Here is `en.json`:
```json
{ "title": "Invoices", "intro": "All invoices for the current year.", "customer": "Customer", "amount": "Amount", "due": "Due", "empty": "No invoices.", "failed": "Could not load the invoices ({{error}})." }
```

`InvoicesController.cs` holds the logic. The class name decides the view folder: `InvoicesController` → `Features/Invoices/`.
```csharp
using DesignSystem.I18n;
using DesignSystem.Stores.Invoices;
using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Invoices;

public sealed record InvoicesModel(IReadOnlyList<Invoice> Items, string? Error);

[Route("/invoices")]
public sealed class InvoicesController(InvoiceService invoices, Texts text) : Controller
{
    [HttpGet("")]
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        try { return View(new InvoicesModel(await invoices.GetAllAsync(ct), null)); }
        catch (HttpRequestException e) { return View(new InvoicesModel([], text.T("invoices:failed", new { error = e.Message }))); }
    }
}
```

`Index.cshtml` only renders:
```cshtml
@model DesignSystem.Features.Invoices.InvoicesModel
@{
  var t = Text.Page("invoices");
  var rows = Model.Items.Select(i => new object?[] { i.Customer, i.Amount.ToString("N2", Text.Culture), i.Due.ToString("d", Text.Culture) });
}
<ds-page title="@t["title"]" intro="@t["intro"]">
  @if (Model.Error is not null) { <ds-alert type="danger">@Model.Error</ds-alert> }
  else if (Model.Items.Count == 0) { <p>@t["empty"]</p> }
  else { <ds-simple-table caption="@t["title"]" head="@(new[] { t["customer"], t["amount"], t["due"] })" rows="@rows" /> }
</ds-page>
```
`<ds-page>` gives you the standard container and the `<h1>`. Every page needs an `<h1>`. `t["key"]` looks in the page's namespace first, then in `common`; use `t["common:actions.save"]` for an explicit shared text and `t.T("key", new { n = 3 })` for `{{n}}` placeholders. Format numbers, dates and sorting with `Text.Culture`, never by hand.

**2. Menu label.** Add `"invoices": "Invoices"` under `menu` in **all three** `src/I18n/locales/{nb,nn,en}.json`.

**3. Home page card.** Add `"invoices": "…"` under `desc` in `src/Features/Home/{nb,nn,en}.json`. The home page shows a card for every page in `Navigation.AllPages`.

**4. Menu entry** in `src/Navigation.cs`:
```csharp
new("content", Children: [new("panels", "/panels"), new("media", "/media"), new("invoices", "/invoices")]),
// or as a top-level item without a dropdown:
new("invoices", "/invoices"),
```
For a new dropdown group, add `new("finance", Children: [...])` and a `menu.finance` label. The path must be the same as the controller's route, or the menu item is not highlighted (and a test fails).

**5. Route.** Nothing more to do: the `[Route("/invoices")]` + `[HttpGet("")]` attributes on the controller are the route. Controllers are found automatically.

**6. State: pick the smallest scope that works**

| The state is… | Use |
|---|---|
| only needed for one request (what to show now) | a view model record built in the action, like `InvoicesModel` |
| in the URL (search, sort, page) | query parameters on the GET action, like `TableController.Index` (`?q=&sort=&page=`) |
| a form the user fills in | a `FormDefinition` (fields, initial values, validator) + `FormStore` + `LiveValidation.Run`. Drafts survive navigation; see `Features/Forms/ProfileForm.cs` and `FormsController.cs` |
| per visitor and kept when you navigate away | a session store like `Stores/Board/BoardStore.cs` (immutable state record + `Update(s => …)`), registered with `AddScoped` |
| shared by everyone, loaded once (cache) | a singleton store like `Stores/Table/TableStore.cs`, registered with `AddSingleton` |
| data from a REST API | a typed `HttpClient` service (below) |

New service in `src/Stores/Invoices/InvoiceService.cs`:
```csharp
using System.Net.Http.Json;

namespace DesignSystem.Stores.Invoices;

public sealed record Invoice(string Id, string Customer, decimal Amount, DateOnly Due);

/// <summary>Typed HttpClient for the invoice API. The base address is set in Program.cs.</summary>
public sealed class InvoiceService(HttpClient http)
{
    /// <summary>Throws HttpRequestException when the API is down or answers with an error status.</summary>
    public async Task<IReadOnlyList<Invoice>> GetAllAsync(CancellationToken ct = default) =>
        await http.GetFromJsonAsync<List<Invoice>>("invoices", ct) ?? [];
}
```
Register it in `src/Program.cs` (add `using DesignSystem.Stores.Invoices;` at the top), next to the other services:
```csharp
builder.Services.AddHttpClient<InvoiceService>(c => c.BaseAddress = new Uri(builder.Configuration["Api:BaseUrl"] ?? "http://localhost:5090/api/"));
```
Set the URL with the environment variable `Api__BaseUrl` (keep the trailing `/`). The page test loads every menu page, so the page must render (with the error alert) when the API is not reachable, as the `catch` above does.

For actions that change data, add a `[HttpPost("…")]` action, include `@Html.AntiForgeryToken()` in the form (every POST is checked), then `TempData.Toast("success", text["…"])` and `return RedirectToAction(nameof(Index));`. `TableController.Reload` is a complete example with a success and an error toast. In the browser, `DS.toast(text, type)` shows a toast and `DS.overlay.show(text)` / `DS.overlay.hide()` blocks the page during a long operation (see `wwwroot/js/components/spinner.js`).

**7. New components (optional).** Write a tag helper in `src/Components/<Name>/<Name>.cs` with `[HtmlTargetElement("ds-<name>")]`; `@addTagHelper *, DesignSystem` in `_ViewImports.cshtml` picks it up. Encode every text with `Html.E()`, and use `Html.N()` for numbers in SVG/CSS. If it needs JavaScript, add `src/wwwroot/js/components/<name>.js` exporting `init(root)` and add it to `modules` in `app.js`. Use only the design system CSS variables (`var(--primary)`, `var(--radius-lg)`, …), never hard-coded colours. Don't edit the CSS files in `src/wwwroot/css/` and `css/components/` that came from the design system, because the next scaffold overwrites them. Put new styles in `src/wwwroot/css/app.css`.

**8. Tests** (in `tests/`). The page test in `PageTests.cs` renders every page in `Navigation.AllPages` in all three languages and checks the `<h1>`, the highlighted menu item and that no raw text keys are shown, and `I18nTests.cs` checks that nb/nn/en have the same keys. Both pick up the new page automatically. Test the logic directly, like `FormTests.cs` and `TableStoreTests.cs`. For the service, give `HttpClient` a stub handler:
```csharp
sealed class StubHandler(string json) : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) =>
        Task.FromResult(new HttpResponseMessage(System.Net.HttpStatusCode.OK) { Content = new StringContent(json, System.Text.Encoding.UTF8, "application/json") });
}

public class InvoiceServiceTests
{
    [Fact]
    public async Task Reads_invoices()
    {
        var http = new HttpClient(new StubHandler("""[{"id":"1","customer":"Kari","amount":100.5,"due":"2026-01-31"}]""")) { BaseAddress = new Uri("http://api.test/") };
        Assert.Equal("Kari", (await new DesignSystem.Stores.Invoices.InvoiceService(http).GetAllAsync()).Single().Customer);
    }
}
```
Test components with `T.Render(new MyTagHelper { … }, "ds-my")` like `ComponentTests.cs`.

**9. Check:** run `dotnet build` and `dotnet test` (a single test: `dotnet test --filter "FullyQualifiedName~Invoice"`). Warnings are errors (`TreatWarningsAsErrors`), so unused variables, nullable warnings and `async` methods without `await` fail the build.

**Checklist:** feature folder (controller + view + 3 language files) · `menu.<key>` ×3 · Home `desc.<key>` ×3 · `Nav` · service/store + `Program.cs` (if needed) · tests.

### Hide or remove a page

The menu comes from `Nav`, but the URL comes from the controller's route attributes. They are separate, so what you change depends on how hidden the page should be:

| Goal | Do this |
|---|---|
| **Remove from menu and URL** (keep the code) | Delete or comment out the entry in `Nav` (`src/Navigation.cs`), and put `[NonController]` on the controller class. The menu item and home card disappear, and the URL falls through to the catch-all route in `HomeController` and shows the home page. |
| **Hide from menu but keep the URL working** (e.g. a link from an email or a page under construction) | Only delete the entry from `Nav`. The controller still answers. No menu item is highlighted on that page, and the page tests no longer cover it. |
| **Hide a whole dropdown group** | Delete the group (`new("content", Children: [...])`) from `Nav`. Add `[NonController]` to its controllers if the URLs should go too. |
| **Delete permanently** | Delete the `Nav` entry and `src/Features/<Name>/`, `menu.<key>` in the 3 common locale files, `desc.<key>` in the 3 Home files, and the store/service and its `Program.cs` line if no other page uses them. Then run `dotnet build && dotnet test`. |
| **Hide one page per environment / feature flag** | Filter `Nav` before it is exported, e.g. `public static readonly IReadOnlyList<NavEntry> Nav = new NavEntry[] { … }.Where(e => e.Key != "invoices" \|\| Environment.GetEnvironmentVariable("SHOW_INVOICES") == "true").ToList();`. For a page inside a group, filter that group's `Children` instead. The URL still works; to block it too, return `NotFound()` from the action when the flag is off. |

Gotchas:
- The Home page links to `/colors` and `/buttons` from its hero buttons. If you hide those pages, update `src/Features/Home/Index.cshtml` too.
- The skill's `verify.mjs` (only used when generating the app) checks a fixed list of the template's routes. If you remove a template page, verify reports it as a FAIL; `dotnet test` follows `Nav` and stays green.
- Texts and `design.config.json` are read once at startup. After changing a JSON file, restart the app.
