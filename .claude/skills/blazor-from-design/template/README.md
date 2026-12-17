# {{NAME}} design system (Blazor WebAssembly)

Generated from `{{SOURCE}}` by the blazor-from-design skill. .NET 10, Blazor WebAssembly (standalone), C# stores, bUnit tests.

- `dotnet watch --project src` – start with hot reload (http://localhost:5080)
- `dotnet test` – unit, component and page tests (xUnit + bUnit)
- `dotnet publish src -c Release -o dist` – static site in `dist/wwwroot` (any static host with SPA fallback to index.html)
- VS Code: F5 ("Debug app") – needs the C# extension (`ms-dotnettools.csharp`) and the Blazor WASM debugging companion (`ms-dotnettools.blazorwasm-companion`). C# Dev Kit is optional; if you install it, it must be on the same release channel (release or pre-release) as C#, or neither extension starts.

Change colours, fonts, corner radius, table page sizes and languages in **src/design.config.json** (compiled in: rebuild or let `dotnet watch` restart).
Texts: `src/I18n/locales/*.json` (shared) and `src/Pages/<Page>/{nb,nn,en}.json` (per page).
Brand-only CSS: `src/wwwroot/css/theme.css`. App layout: `src/wwwroot/css/app.css`.

## Developer guide

### Where things live

| What | Where |
|---|---|
| Menu (groups, order, paths) | `src/Navigation.cs` – `Nav` (`AllPages` is the flat list) |
| Routes (path → page component) | `@page "/<path>"` at the top of each page's `.razor` file. `src/App.razor` holds the router; unknown paths show the home page |
| App shell (header, footer, toasts, overlay, theme) | `src/Layout/MainLayout.razor` |
| Pages | `src/Pages/<Name>/` – `<Name>Page.razor` (view), `<Name>Page.razor.cs` (logic, partial class), `nb/nn/en.json` (texts). Pages inherit `PageBase` and wrap their content in `<PageShell>` |
| Reusable components | `src/Components/<Family>/*.razor`, inheriting `DsComponent`. Styles in `src/wwwroot/css/components/<family>.css` (generated), tests in `tests/Components/` |
| Global state (stores) | `src/Stores/<Feature>/<Feature>Store.cs`, a class deriving from `Store` (`src/Stores/Store.cs`), registered as a singleton in `src/ServiceSetup.cs` |
| Re-render when a store changes | `Subscribe(store)` from `DsComponent` (unsubscribes on dispose) |
| Form state + validation | `src/Stores/Forms/FormModel.cs` (per page) + `FormStore.cs` (drafts per form id). Example form: `src/Pages/Forms/ProfileForm.cs` |
| Toasts / full-page overlay | `ToastStore` (`Success`, `Error`, `Info`, `Warning`) / `UiStore` (`ShowOverlay`, `HideOverlay`) |
| Shared texts (menu, buttons, validation) | `src/I18n/locales/{nb,nn,en}.json` (namespace `common`). Translator: `src/I18n/Texts.cs` (`T`) |
| Brand (colours, fonts, radius, languages, table sizes) | `src/design.config.json` → `src/Config/DesignConfig.cs` → `src/Theme/ThemeVars.cs` |
| Services (DI) | `src/ServiceSetup.cs` – `AddDesignSystem`, used by `src/Program.cs` and by the tests |
| Browser APIs Blazor can't reach | `src/wwwroot/js/ds.js` (`window.ds.*`), called through `IJSRuntime` |

How a request flows: **URL** → router in `App.razor` finds the page with that `@page` → `MainLayout` → `<Name>Page.razor` → its code-behind `<Name>Page.razor.cs` gets stores with `[Inject]`, calls `Subscribe(store)` and gets texts with `T["key"]` → renders components from `src/Components`.

Rule of thumb: the `.razor` file only renders. All logic (state, loading, event handlers, formatting) lives in the `.razor.cs` partial class, and shared state lives in a store, so you can test it without markup.

### Add a new page

Example: an **Invoices** page at `/invoices`, shown in the *Content* menu group. Use the key `invoices` everywhere. The key must be the page folder name in camelCase (`Invoices` → `invoices`, `HeaderFooter` → `headerFooter`), because the page's text namespace is derived from the folder, and the menu and home page look up `menu.<key>` and `desc.<key>`.

**1. Create the page folder** `src/Pages/Invoices/`

`nb.json`, `nn.json`, `en.json` must have the same keys (a test fails if they differ). They are compiled in automatically. Here is `en.json`:
```json
{ "title": "Invoices", "intro": "All invoices for the current year.", "reload": "Reload", "failed": "Could not load invoices: {{error}}" }
```

`InvoicesPage.razor` only renders:
```razor
@page "/invoices"
@inherits PageBase
<PageShell Title="@T["title"]" Intro="@T["intro"]">
    <Button Icon="download" Loading="Loading" OnClick="Load">@T["reload"]</Button>
    @if (Loading)
    {
        <Spinner Label="@T["common:loading"]" />
    }
    else
    {
        <ul>@foreach (var i in Store.Items){<li @key="i.Id">@i.Customer – @i.Amount.ToString("N2", T.Culture)</li>}</ul>
    }
</PageShell>
```
`PageShell` gives you the standard container and the `<h1>`. Every page needs an `<h1>` (focus moves to it on navigation).

`InvoicesPage.razor.cs` holds the logic:
```csharp
using DesignSystem.Stores.Invoices;
using DesignSystem.Stores.Table;
using DesignSystem.Stores.Toasts;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Invoices;

public partial class InvoicesPage
{
    [Inject] private InvoicesStore Store { get; set; } = default!;
    [Inject] private ToastStore Toasts { get; set; } = default!;

    protected override string Namespace => "invoices";   // = page key = folder in camelCase

    private bool Loading => Store.Status == LoadStatus.Loading;

    protected override async Task OnInitializedAsync()
    {
        Subscribe(Store);
        if (Store.Status == LoadStatus.Idle) await Load();
    }

    private async Task Load()
    {
        try { await Store.FetchAsync(); }
        catch (HttpRequestException e) { Toasts.Error(T.T("failed", ("error", e.Message))); }
    }
}
```
`T["key"]` looks in the page's texts first, then in `common`. Use `T["common:…"]` to be explicit and `T.T("key", ("name", value))` for `{{name}}` placeholders. Format numbers and dates with `T.Culture`, never by hand.

**2. Menu label.** Add `"invoices": "Invoices"` under `menu` in **all three** `src/I18n/locales/{nb,nn,en}.json`.

**3. Home page card.** Add `"invoices": "…"` under `desc` in `src/Pages/Home/{nb,nn,en}.json`. The home page shows a card for every page in the menu (`Navigation.AllPages`).

**4. Menu entry** in `src/Navigation.cs`:
```csharp
new("content", Children: [new("panels", "/panels"), new("media", "/media"), new("invoices", "/invoices")]),
// or as a top-level item without a dropdown:
new("invoices", "/invoices"),
```
For a new dropdown group, add `new("finance", Children: [...])` and a `menu.finance` label.

**5. Route.** The `@page "/invoices"` line in step 1 *is* the route; there is no route table. The path must be the same as in `Navigation.cs` (a test checks this).

**6. State: pick the smallest scope that works**

| The state is… | Use |
|---|---|
| only needed while the page is open (open/closed, a toggle, a busy flag) | a private field in `InvoicesPage.razor.cs` (like `_busy` in `Pages/Spinner/SpinnerPage.razor.cs`) |
| a form the user fills in | a `FormDefinition` + `FormModel` (below). Drafts survive navigation; see `Pages/Forms/` |
| data from an API, or state shared across pages / kept when you navigate away | a store (below) |

A form: put the fields, initial values and validator in `src/Pages/Invoices/InvoiceForm.cs`. Errors are keys in `common:form.*`:
```csharp
using DesignSystem.Stores.Forms;

namespace DesignSystem.Pages.Invoices;

public static class InvoiceForm
{
    public static readonly FormDefinition Definition = new("invoice", new FormValues { ["customer"] = [], ["amount"] = [] }, Validate);

    private static Dictionary<string, ErrorMsg> Validate(FormValues v)
    {
        var e = new Dictionary<string, ErrorMsg>();
        if (v.Get("customer").Trim().Length == 0) e["customer"] = new("form.required");
        if (!decimal.TryParse(v.Get("amount"), System.Globalization.CultureInfo.InvariantCulture, out var n) || n <= 0) e["amount"] = new("form.pattern");
        return e;
    }
}
```
In the page: `[Inject] private FormStore Forms { get; set; } = default!;`, `Form = new FormModel(Forms, InvoiceForm.Definition)` in `OnInitialized`, and in the markup `<TextField Label="…" Value="@Form.Get("customer")" ValueChanged="@(v => Form.Set("customer", v))" Error="@Form.Error("customer", T)" />` with `<Button Type="submit" Disabled="!Form.IsValid">`. `Form.Submit()` returns true when it saved. Copy the wiring from `Pages/Forms/FormsPage.razor(.cs)`.

A store in `src/Stores/Invoices/InvoicesStore.cs`:
```csharp
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using DesignSystem.Stores.Table;

namespace DesignSystem.Stores.Invoices;

public sealed record Invoice(string Id, string Customer, decimal Amount);

/// <summary>Invoices from the API. A singleton, so the list is kept when you leave the page.</summary>
public sealed class InvoicesStore(HttpClient http) : Store
{
    public IReadOnlyList<Invoice> Items { get; private set; } = [];
    public LoadStatus Status { get; private set; } = LoadStatus.Idle;
    public string? Error { get; private set; }

    public async Task FetchAsync()
    {
        Status = LoadStatus.Loading; Error = null; Notify();
        try
        {
            Items = await http.GetFromJsonAsync("api/invoices", InvoicesJson.Default.ListInvoice) ?? [];
            Status = LoadStatus.Succeeded;
        }
        catch (HttpRequestException e) { Status = LoadStatus.Failed; Error = e.Message; throw; }
        finally { Notify(); }
    }
}

// Source-generated JSON (trim-safe, like Config/DesignConfig.cs): camelCase JSON ↔ PascalCase C#.
[JsonSourceGenerationOptions(JsonSerializerDefaults.Web)]
[JsonSerializable(typeof(List<Invoice>))]
internal sealed partial class InvoicesJson : JsonSerializerContext;
```
State changes only through methods that end with `Notify()`; that is what makes subscribed components re-render. `LoadStatus` is reused from `Stores/Table/TableStore.cs`.

Register the store in `src/ServiceSetup.cs`: `services.AddSingleton<InvoicesStore>();`. The template has no `HttpClient` yet, so register one in `src/Program.cs`, before `AddDesignSystem`:
```csharp
builder.Services.AddSingleton(new HttpClient { BaseAddress = new Uri(builder.HostEnvironment.BaseAddress) });
```
Use the API's URL as `BaseAddress` if it runs on another host (the API must then allow CORS from the app's origin). It is a singleton because the stores are singletons.

Put filtering and sorting in the store as methods that take a `CultureInfo`, as `TableStore.Visible(culture)` / `View(culture)` do, and call them with `T.Culture`. Sort text with `culture.CompareInfo` so Æ Ø Å sort correctly. Memoize when the list is large (thousands of rows).

Show results with `ToastStore` (`Toasts.Success(T["saved"])`). To block the whole page during a long operation, inject `UiStore` and call `Ui.ShowOverlay(text)` / `Ui.HideOverlay()`, as `Pages/Spinner/SpinnerPage.razor.cs` does.

**7. New components (optional).** Put them in `src/Components/<Family>/`, inherit `DsComponent`, and add the namespace to `src/_Imports.razor`. Use only the design system CSS variables (`var(--primary)`, `var(--radius-lg)`, …), never hard-coded colours. Don't edit the CSS files in `src/wwwroot/css/` and `css/components/` that came from the design system, because the next scaffold overwrites them. Put new styles in `src/wwwroot/css/app.css` (or a new file linked in `src/wwwroot/index.html` after `app.css`). Scoped `.razor.css` files don't work here: the `DesignSystem.styles.css` bundle isn't linked.

**8. Tests** (in `tests/`, xUnit + bUnit):
- Add `typeof(InvoicesPage)` (and `using DesignSystem.Pages.Invoices;`) to `Pages` in `tests/PageTests.cs`. Every page is then rendered in nb, nn and en and checked for raw text keys, and the menu path is checked against the `@page` routes. **The tests fail until you do this.**
- Tests have no `HttpClient`. Add a fake one and register it in the `DsTest` constructor in `tests/TestHelpers.cs`: `Services.AddSingleton(FakeHttp.Client("[]"));`
  ```csharp
  using System.Net;
  using System.Text;

  namespace DesignSystem.Tests;

  /// <summary>An HttpClient that answers every request with the same JSON.</summary>
  public sealed class FakeHttp(string json, HttpStatusCode status) : HttpMessageHandler
  {
      public static HttpClient Client(string json, HttpStatusCode status = HttpStatusCode.OK) =>
          new(new FakeHttp(json, status)) { BaseAddress = new Uri("http://localhost/") };

      protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) =>
          Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(json, Encoding.UTF8, "application/json") });
  }
  ```
- Test the store like `tests/TableStoreTests.cs` does:
  ```csharp
  [Fact]
  public async Task Fetch_loads_invoices_and_fails_on_http_errors()
  {
      var s = new InvoicesStore(FakeHttp.Client("""[{ "id": "1", "customer": "Kari", "amount": 100 }]"""));
      await s.FetchAsync();
      Assert.Equal((LoadStatus.Succeeded, "Kari"), (s.Status, s.Items.Single().Customer));
      var failing = new InvoicesStore(FakeHttp.Client("", HttpStatusCode.ServiceUnavailable));
      await Assert.ThrowsAsync<HttpRequestException>(failing.FetchAsync);
      Assert.Equal(LoadStatus.Failed, failing.Status);
  }
  ```
- For a page test, inherit `DsTest` and use `RenderIn<InvoicesPage>("en")` (it cascades the texts for that language); `Get<InvoicesStore>()` gives you the store. See `PageTests.Table_page_fetches_rows_and_toasts_in_the_current_language`.

**9. Check:** run `dotnet test`, then `dotnet build src`. Warnings are errors (`TreatWarningsAsErrors`), so nullable warnings and unused variables or fields break the build. A new JSON file makes `dotnet watch` restart, because texts are compiled in.

**Checklist:** page folder (`.razor` + `.razor.cs` + 3 language files) · `menu.<key>` ×3 · Home `desc.<key>` ×3 · `Navigation.cs` · `@page` · store + `ServiceSetup.cs` (+ `HttpClient` in `Program.cs`, if needed) · `PageTests.Pages` + tests.

### Hide or remove a page

The menu comes from `Navigation.Nav`, but the route comes from the page's `@page` line. They are separate, so what you change depends on how hidden the page should be:

| Goal | Do this |
|---|---|
| **Remove from menu and URL** (keep the code) | Delete or comment out the entry in `Nav` (`src/Navigation.cs`), **and** delete the `@page "/invoices"` line in `InvoicesPage.razor`. The menu item and home card disappear; the URL then shows the home page. The page can stay in `PageTests.Pages` (it is still rendered as a component). |
| **Hide from menu but keep the URL working** (e.g. a link from an email or a page under construction) | Delete the entry from `Nav` only. The `@page` route keeps working. No menu item will be highlighted on that page. |
| **Hide a whole dropdown group** | Delete the group (`new("content", Children: [...])`) from `Nav`. Its pages' URLs keep working until you also remove their `@page` lines. |
| **Delete permanently** | Delete the `Nav` entry, the `src/Pages/<Name>/` folder, the page in `PageTests.Pages` and its `using`, `menu.<key>` in the 3 common locale files, `desc.<key>` in the 3 Home files, and the store, its `ServiceSetup.cs` line and its tests if no other page uses them (plus the `HttpClient` in `Program.cs` if nothing else needs it). Then run `dotnet test`. A leftover reference is a build error. |
| **Only in development builds** | Wrap the entry in `Navigation.cs` in `#if DEBUG` … `#endif` (`dotnet watch` and `dotnet test` build Debug, `dotnet publish -c Release` doesn't). The `@page` URL still works in Release. For a custom flag, define it in `src/DesignSystem.csproj` (`<DefineConstants>$(DefineConstants);SHOW_INVOICES</DefineConstants>`) and use `#if SHOW_INVOICES`. |

Gotchas:
- The Home page's hero buttons go to `/colors` and `/buttons` (`Go("/colors")` in `src/Pages/Home/HomePage.razor`). If you hide those pages, update the buttons too.
- `I18nTests` checks that every page in the menu has compiled-in texts under its key, and that nb, nn and en have exactly the same keys in every file. A missing translation fails `dotnet test`.
- Leftover `menu.<key>` / `desc.<key>` texts do no harm, but delete them with the page to keep the files clean.
