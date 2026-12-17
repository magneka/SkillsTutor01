# {{NAME}} design system (Rust + WebAssembly + Yew)

Generated from `{{SOURCE}}` by the rustwasm-from-design skill.

- `trunk serve --open` – start (http://localhost:8080)
- `cargo test` – unit + render tests (wasm-bindgen-test in Node)
- `trunk build --release` – type-check and build to `dist/`

The Rust version is pinned in `rust-toolchain.toml` (rustup installs it on first use). Tests need `wasm-bindgen-test-runner` with the same version as `wasm-bindgen` in Cargo.lock:
`cargo install wasm-bindgen-cli --version <version> --locked`.

Change colours, fonts, corner radius, table page sizes and languages in **src/design.config.json**.
Texts: `src/i18n/locales/*.json` (shared) and `src/pages/<page>/{nb,nn,en}.json` (per page).

## Developer guide

### Where things live

| What | Where |
|---|---|
| Menu (groups, order, labels) | `src/navigation.rs` – `NAV` (labels come from `menu.<key>` in the shared texts) |
| Routes (URL → page component) | `src/routes.rs` – the `Route` enum (`#[at("/path")]`) and the `switch` function |
| App shell (header, footer, toasts, overlay) | `src/app.rs` – `App` and `Layout` |
| Links and navigation in code | `src/router.rs` – `<Link to={Route::X}>`, `go(&navigator, Route::X)` |
| Pages | `src/pages/<page>/` – `mod.rs` (the component), `logic.rs` (texts bundle, data, rules, async loading, tests), `nb/nn/en.json` (texts). Every page module is listed in `src/pages/mod.rs` |
| Page wrapper | `PageShell` (container + `<h1>` + intro) and `Demo` in `src/pages/mod.rs` |
| Reusable components | `src/components/<family>/` – `mod.rs` (components + tests at the bottom), `<family>.css` |
| Global state (stores) | `src/stores/<name>.rs` – a `Reducible` state + action enum + `use_<name>()` hook, provided by `StoreProvider` in `src/stores/mod.rs` |
| Toasts and loading overlay | `src/stores/ui.rs` – `use_toast()` (`.success/.info/.warning/.error`), `UiAction::ShowOverlay`/`HideOverlay` via `use_ui()` |
| Form state + validation | `src/forms/mod.rs` – `use_form(id, initial, validate)` (drafts are kept in the forms store, `src/stores/forms.rs`) |
| Texts / translation | `src/i18n/mod.rs` – `use_t("<page>", &logic::TEXT)` and `use_common()`; shared texts in `src/i18n/locales/{nb,nn,en}.json` (namespace `common`) |
| Numbers, dates, sorting | `src/intl.rs` – `NumberFormat`, `DateFormat`, `Collator` (the browser's `Intl`) |
| Brand (colours, fonts, radius, languages, table sizes) | `src/design.config.json` → `src/theme/` (read with `theme::config()`) |
| Test helpers | `src/test_util.rs` – `render(html)` / `render_with(html, path, lang)` render to a string inside every store and a router |

How a request flows: **URL** → `Route` in `routes.rs` → `switch` → `<XPage />` in `pages/<page>/mod.rs` → reads a store with `use_<name>()` and texts with `use_t` → calls functions in `logic.rs` → renders components from `src/components`.

Rule of thumb: `mod.rs` renders and wires callbacks. Everything you can test without markup (texts bundle, validation, data shaping, formatting, async loading) goes in `logic.rs`.

### Add a new page

Example: an **Invoices** page at `/invoices`, shown in the *Content* menu group. Use the key `invoices` for the folder, the text namespace, the menu label and the home card.

**1. Create the page folder** `src/pages/invoices/`

`nb.json`, `nn.json`, `en.json` must have the same keys. Here is `en.json`:
```json
{
  "title": "Invoices",
  "intro": "All invoices for the current year.",
  "reload": "Reload",
  "loaded_one": "{{count}} invoice loaded",
  "loaded_other": "{{count}} invoices loaded",
  "failed": "Could not load the invoices ({{error}})"
}
```
`_one`/`_other` are picked by the `count` value. Keys can be nested (`"c": { "customer": "…" }` → `t.t("c.customer")`), and `common:` reads a shared text (`t.t("common:actions.save")`).

`logic.rs` holds the texts bundle and the logic:
```rust
use crate::i18n::{Bundle, T};
use crate::stores::invoices::{fetch_invoices, InvoicesState};
use crate::stores::ui::Toast;
use yew::prelude::*;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

/// Fetch the invoices and toast the result in the current language.
pub async fn load(store: UseReducerDispatcher<InvoicesState>, toast: Toast, t: T) {
    match fetch_invoices(store).await {
        Ok(n) => toast.success(t.f("loaded", &[("count", &n)])),
        Err(e) => toast.error(t.f("failed", &[("error", &e)])),
    };
}
```

`mod.rs` renders the page:
```rust
mod logic;

use crate::components::buttons::Button;
use crate::components::icon::IconName;
use crate::components::spinner::Spinner;
use crate::i18n::use_t;
use crate::intl::NumberFormat;
use crate::pages::PageShell;
use crate::stores::invoices::use_invoices;
use crate::stores::table::Status;
use crate::stores::ui::use_toast;
use wasm_bindgen_futures::spawn_local;
use yew::prelude::*;

#[function_component]
pub fn InvoicesPage() -> Html {
    let t = use_t("invoices", &logic::TEXT); // namespace = page key
    let invoices = use_invoices();
    let toast = use_toast();
    let money = use_memo(t.locale(), |l| NumberFormat::money(l));
    let load = {
        let (d, toast, t) = (invoices.dispatcher(), toast.clone(), t.clone());
        Callback::from(move |_: ()| spawn_local(logic::load(d.clone(), toast.clone(), t.clone())))
    };
    {
        // first visit: fetch (the store keeps the data when you navigate away and back)
        let (load, idle) = (load.clone(), invoices.status == Status::Idle);
        use_effect_with((), move |_| {
            if idle {
                load.emit(())
            }
        });
    }
    let loading = invoices.status == Status::Loading;
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <Button icon={IconName::Download} {loading} onclick={load.reform(|_| ())}>{ t.t("reload") }</Button>
            if loading {
                <Spinner label={t.t("common:loading")} />
            } else {
                <ul>{ for invoices.items.iter().map(|i| html! {
                    <li key={i.id.clone()}>{ format!("{} – {}", i.customer, money.format(i.amount)) }</li>
                }) }</ul>
            }
        </PageShell>
    }
}
```
`PageShell` gives you the standard container and the `<h1>`. Every page needs an `<h1>`. Format numbers and dates with `src/intl.rs`, never by hand.

Then add `pub mod invoices;` to `src/pages/mod.rs`.

**2. Menu label.** Add `"invoices": "Invoices"` under `menu` in **all three** `src/i18n/locales/{nb,nn,en}.json`. A test fails if the three files don't have the same keys.

**3. Home page card.** Add `"invoices": "…"` under `desc` in `src/pages/home/{nb,nn,en}.json`. The home page shows a card for every page in the menu (`logic::cards()` = `all_pages()`).

**4. Route** in `src/routes.rs`: add a variant to `Route` (before `NotFound`) and an arm to `switch`:
```rust
#[at("/invoices")]
Invoices,
// …
Route::Invoices => html! { <pages::invoices::InvoicesPage /> },
```
`switch` is a `match`, so the build fails until every variant has an arm.

**5. Menu entry** in `src/navigation.rs`:
```rust
NavEntry::Group { key: "content", children: &[page("panels", Route::Panels), page("media", Route::Media), page("invoices", Route::Invoices)] },
// or as a top-level item without a dropdown:
NavEntry::Page(page("invoices", Route::Invoices)),
```
For a new dropdown group, add `NavEntry::Group { key: "finance", children: &[...] }` and a `menu.finance` label. The header test `menu_has_groups_pages_and_marks_the_active_page_and_group` (in `src/components/header/mod.rs`) counts the groups, so update that number too.

**6. State: pick the smallest scope that works**

| The state is… | Use |
|---|---|
| only needed while the page is open (open/closed, a toggle) | `use_state` / `use_reducer` in the page component (see `pages/spinner/mod.rs`) |
| a form the user fills in | `use_form("invoice", logic::initial, logic::validate)` from `src/forms/mod.rs`, with `initial()` and `validate()` (returning `FormErrors` with `ErrorMsg::new("form.required")` etc.) in `logic.rs`. Drafts survive navigation; see `pages/forms/` and `pages/modals/` |
| data from an API, or state shared across pages / kept when you navigate away | a store in `src/stores/` (below) |

The template has no HTTP client (its table "API" is simulated in `stores/table.rs`, `fetch_rows`). For real calls add one to `Cargo.toml`:
```toml
gloo-net = { version = "0.6", default-features = false, features = ["http", "json"] }
```

New store `src/stores/invoices.rs`:
```rust
//! Invoices from the API.
use super::table::Status;
use serde::Deserialize;
use std::rc::Rc;
use yew::prelude::*;

#[derive(Clone, PartialEq, Debug, Deserialize)]
pub struct Invoice {
    pub id: String,
    pub customer: String,
    pub amount: f64,
}

#[derive(Clone, PartialEq, Debug)]
pub struct InvoicesState {
    pub items: Rc<Vec<Invoice>>,
    pub status: Status,
    pub error: Option<String>,
}

impl Default for InvoicesState {
    fn default() -> Self {
        Self { items: Rc::new(vec![]), status: Status::Idle, error: None }
    }
}

pub enum InvoicesAction {
    Loading,
    Loaded(Vec<Invoice>),
    Failed(String),
}

impl Reducible for InvoicesState {
    type Action = InvoicesAction;
    fn reduce(self: Rc<Self>, action: Self::Action) -> Rc<Self> {
        let mut s = (*self).clone();
        match action {
            InvoicesAction::Loading => {
                s.status = Status::Loading;
                s.error = None;
            }
            InvoicesAction::Loaded(items) => {
                s.items = Rc::new(items);
                s.status = Status::Succeeded;
            }
            InvoicesAction::Failed(e) => {
                s.status = Status::Failed;
                s.error = Some(e);
            }
        }
        Rc::new(s)
    }
}

pub type InvoicesStore = UseReducerHandle<InvoicesState>;

#[hook]
pub fn use_invoices() -> InvoicesStore {
    use_context::<InvoicesStore>().expect("wrap the app in <StoreProvider>")
}

/// GET /api/invoices into the store. Returns the number of invoices or the error text.
pub async fn fetch_invoices(store: UseReducerDispatcher<InvoicesState>) -> Result<usize, String> {
    store.dispatch(InvoicesAction::Loading);
    let result = async {
        let res = gloo_net::http::Request::get("/api/invoices").send().await.map_err(|e| e.to_string())?;
        if !res.ok() {
            return Err(format!("HTTP {}", res.status()));
        }
        res.json::<Vec<Invoice>>().await.map_err(|e| e.to_string())
    }
    .await;
    match result {
        Ok(items) => {
            let n = items.len();
            store.dispatch(InvoicesAction::Loaded(items));
            Ok(n)
        }
        Err(e) => {
            store.dispatch(InvoicesAction::Failed(e.clone()));
            Err(e)
        }
    }
}
```
Register it in `src/stores/mod.rs`: add `pub mod invoices;` and `use invoices::{InvoicesState, InvoicesStore};`, create it in `StoreProvider` with `let invoices = use_reducer(InvoicesState::default);`, and wrap the children in one more `<ContextProvider<InvoicesStore> context={invoices}>…</ContextProvider<InvoicesStore>>`.

During development, `trunk serve` can forward `/api` to your backend. Add this to `Trunk.toml`:
```toml
[[proxy]]
backend = "http://localhost:5000/api/"
```

Keep filtering and sorting in the store and recompute it only when an input changes, as `stores/table.rs` does (`filter_sort`, `refilter`). For language-aware sorting use `crate::intl::Collator::new(locale)`. Put big lists in an `Rc<Vec<…>>` so cloning the state stays cheap.

Show results with `use_toast()` (`toast.success(...)`, `toast.error(...)`). To block the whole page during a long operation, `use_ui().dispatch(UiAction::ShowOverlay(text))` and later `UiAction::HideOverlay` (see `pages/spinner/mod.rs`).

**7. New components (optional).** Put them in `src/components/<family>/mod.rs`, add `pub mod <family>;` to `src/components/mod.rs`, and put tests in a `tests` module at the bottom. Use only the design system CSS variables (`var(--primary)`, `var(--radius-lg)`, …), never hard-coded colours. Don't edit the component CSS files that came from the design system, because the next scaffold overwrites them. Put new styles in `src/styles/app.css`, or in a new CSS file that you add to `index.html` with `<link data-trunk rel="css" href="…" />` (before `app.css` and `theme.css`).

**8. Tests.** Tests run in Node with `#[wasm_bindgen_test]`, in a `#[cfg(test)] mod tests` at the bottom of the file:
- Store: reduce actions directly, as `stores/table.rs` does: `Rc::new(InvoicesState::default()).reduce(InvoicesAction::Loaded(vec![…]))` (`use super::*;` in the store's test module brings `Reducible` into scope).
- Page logic: plain functions in `logic.rs` (see `pages/forms/logic.rs`).
- Markup: `let s = crate::test_util::render_with(html! { <InvoicesPage /> }, "/invoices", Language::En).await;` and assert on the string. The default test language (`render`) is `nb`.

`every_page_renders_in_every_language` in `src/pages/mod.rs` already renders every page in `NAV` in all three languages and fails on missing texts, so a new page is covered as soon as it is in the menu. Effects don't run in these render tests, so no request is sent.

**9. Check:** run `cargo test` and `trunk build --release`. Optionally `cargo clippy` and `cargo fmt` (settings in `rustfmt.toml`). Unused code is only a warning (`#![allow(dead_code)]` in `main.rs`); a missing `switch` arm or a misspelled module is an error.

**Checklist:** page folder (`mod.rs` + `logic.rs` + 3 language files) · `pub mod` in `pages/mod.rs` · `menu.<key>` ×3 · Home `desc.<key>` ×3 · `Route` variant + `switch` arm · `NAV` · store + `StoreProvider` (if needed) · tests.

### Hide or remove a page

The menu (`NAV`) and the routes (`Route`) are separate, so a page can be in one without the other:

| Goal | Do this |
|---|---|
| **Hide from menu but keep the URL working** (e.g. a link from an email or a page under construction) | Delete or comment out the entry in `NAV` (`src/navigation.rs`). The menu item and the home card disappear; `/invoices` still opens the page. No menu item is highlighted on that page. |
| **Remove from menu and URL** (keep the code) | Do the row above, then delete the `Route::Invoices` variant and its `switch` arm in `src/routes.rs`. The URL then falls through to `NotFound`, which shows the home page. The page module can stay. |
| **Hide a whole dropdown group** | Delete the `NavEntry::Group { key: "content", … }` object from `NAV`, and update the group count in the header test. |
| **Delete permanently** | Do the second row, then delete `src/pages/<page>/` and its `pub mod` line in `pages/mod.rs`, `menu.<key>` in the 3 shared locale files, `desc.<key>` in the 3 Home files, and the store (module, `use`, `use_reducer` and `ContextProvider` in `stores/mod.rs`) if no other page uses it. Then run `cargo test && trunk build --release`. |
| **Hide one page per build / feature flag** | Use a Cargo feature. In `Cargo.toml`: `[features]` `invoices = []`. In `NAV`, put `#[cfg(feature = "invoices")]` on the line `page("invoices", Route::Invoices),` (or on the `NavEntry::Page(…)` line). Build with `trunk build --release --features invoices` (or `data-cargo-features="invoices"` on the `rel="rust"` link in `index.html`) and test with `cargo test --features invoices`. Without the feature, only the menu item is gone (the URL works, as in the first row). |

Things to watch:
- The home page's hero buttons go to `Route::Colors` and `Route::Buttons` (`src/pages/home/mod.rs`). If you delete those routes, the build fails until you change the buttons.
- The header and footer logos link to `Route::Home`; keep that route.
- The skill's `verify.mjs` checks a fixed list of the template's routes (each must render a heading and have an active menu item). After you hide or remove a template page, expect a FAIL line for it there; `cargo test` and `trunk build --release` are your checks.
