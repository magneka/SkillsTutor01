# {{NAME}} design system (Elm)

Generated from `{{SOURCE}}` by the elm-from-design skill.

- `npm run dev` – start (Vite + vite-plugin-elm, http://localhost:5173)
- `npm test` – unit and view tests (elm-test)
- `npm run build` – type-check (elm make) and build to `dist/`

Change colours, fonts, corner radius, table page sizes and languages in **src/design.config.json**.
Texts: `src/i18n/locales/*.json` (shared) and `src/Pages/<Page>/{nb,nn,en}.json` (per page).

## Developer guide

### Where things live

| What | Where |
|---|---|
| URLs (route → path, URL parser) | `src/Route.elm` – `type Route`, `all`, `toPath`, `fromUrl` |
| Menu (groups, order, labels) | `src/Navigation.elm` – `nav` (`Group` / `Single`), `allPages` |
| App shell, wiring of every page and store | `src/Main.elm` – `Model`, `Msg`, `update`, `applyEffect`, `enterRoute`, `page` |
| What pages may ask the app to do | `src/Effect.elm` – `Ui`, `Forms`, `Table`, `Board`, `Cmd`, `Navigate`, `Batch` |
| Read-only context for every view | `src/Shared.elm` – config, texts, current route and the stores |
| Pages | `src/Pages/<Name>.elm` (model, update, view), `src/Pages/<Name>/Logic.elm` (rules, validation), `src/Pages/<Name>/{nb,nn,en}.json` (texts) |
| Page wrapper with the `<h1>` | `src/Pages/Section.elm` – `pageShell`, `demo`, `demoRow` |
| Reusable components | `src/Components/<Name>.elm` + `<Name>.css`, tests in `tests/ComponentsTest.elm` |
| Global state (stores) | `src/Store/<Name>.elm` – `Model`, `Msg`, `init`, pure `update` (`Ui` = toasts + overlay, `Forms`, `Table`, `Board`, `Language`) |
| Form state + validation | `src/Form.elm` (drafts are kept in `Store/Forms.elm`) |
| Texts | `src/I18n.elm` – `I18n.page "<page>"`, `t`, `tp`; shared texts in `src/i18n/locales/{nb,nn,en}.json` (namespace `common`) |
| Numbers, dates, sorting per language | `src/Intl.elm` – `int`, `fixed`, `dateMedium`, `compare`, `collationKey` |
| JavaScript (CSS imports, flags, ports) | `src/main.js`, `src/Ports.elm` |
| Brand (colours, fonts, radius, languages, table sizes) | `src/design.config.json` → `src/Config.elm` → `src/Theme.elm` |

How a request flows: **URL** → `Route.fromUrl` → `Main.page` → `Pages.<Name>.view shared model` → reads stores from `Shared`, texts from `I18n.page` → renders components from `src/Components`. A click → page `Msg` → `Pages.<Name>.update` returns `( Model, Effect Msg )` → `Main.applyEffect` updates the store or runs the command.

Rule of thumb: the page module only renders and updates. Rules (validation, data shaping) go in `src/Pages/<Name>/Logic.elm` or in a store, so you can test them without the view. Pages never change a store directly; they return an `Effect`.

### Add a new page

Example: an **Invoices** page at `/invoices`, shown in the *Content* menu group, with data from `GET /api/invoices`. Use the key `invoices` for texts and the menu. The Elm compiler checks every `case` on `Route` and `Msg`, so if you forget a step in `Route.elm` or `Main.elm`, `npm run build` tells you where.

**1. Texts** in `src/Pages/Invoices/`

`nb.json`, `nn.json`, `en.json` must have the same keys. Here is `en.json`:
```json
{ "title": "Invoices", "intro": "All invoices for the current year.", "reload": "Reload", "failed": "Could not load invoices ({{error}})." }
```
`src/main.js` loads every `src/Pages/<Folder>/*.json` automatically. The namespace is the folder name with a lower-case first letter (`Invoices` → `invoices`, `HeaderFooter` → `headerFooter`).

**2. Menu label.** Add `"invoices": "Invoices"` under `menu` in **all three** `src/i18n/locales/{nb,nn,en}.json`.

**3. Home page card.** Add `"invoices": "…"` under `desc` in `src/Pages/Home/{nb,nn,en}.json`. The home page shows a card for every page in `Navigation.allPages`.

**4. Route** in `src/Route.elm`: add the constructor to `type Route`, to `all` (the URL parser is built from it) and to `toPath`:
```elm
type Route
    = Home
      -- …
    | Invoices

all =
    [ Home, {- … -} HeaderFooter, Invoices ]

toPath route =
    case route of
        -- …
        Invoices ->
            "/invoices"
```
Paths must have **one segment** (`/invoices`). The parser in `fromUrl` only maps single-segment paths; a path like `/finance/invoices` needs a change there.

**5. Menu entry** in `src/Navigation.elm`:
```elm
, Group "content" [ Page "panels" Panels, Page "media" Media, Page "invoices" Invoices ]
-- or as a top-level item without a dropdown:
, Single (Page "invoices" Invoices)
```
For a new dropdown group, add `Group "finance" [ … ]` and a `menu.finance` label.

**6. State: pick the smallest scope that works**

| The state is… | Use |
|---|---|
| only needed while the page is open (open/closed, a toggle) | the page's own `Model` + `init`, registered in `Pages` / `initPages` in `Main.elm`. It is reset to `init` every time the route changes (see `Pages.Spinner`) |
| a form the user fills in | `Form` (`src/Form.elm`) with a `Form` record in `Pages/<Name>/Logic.elm`. Drafts live in the forms store and survive navigation; only "touched" is page state. See `Pages/Forms.elm` + `Pages/Forms/Logic.elm` |
| data from an API, or state shared across pages / kept when you navigate away | a store module in `src/Store/` (below) |

A form, for reference (`src/Pages/Invoices/Logic.elm`):
```elm
module Pages.Invoices.Logic exposing (form, validate)

import Dict
import Form exposing (Errors, Form)
import Store.Forms exposing (Value(..), Values)


form : Form
form =
    { id = "invoice", initial = Dict.fromList [ ( "customer", Text "" ) ], validate = validate }


validate : Values -> Errors
validate v =
    if String.trim (Form.getText "customer" v) == "" then
        Dict.singleton "customer" (Form.error "form.required")

    else
        Dict.empty
```
The page keeps a `Form.State` in its model, calls `Form.set` on input (returns a `Forms.Msg` → `Effect.Forms`), shows `Form.err` under each field and disables save with `Form.isValid`. Error keys point to `common:form.*`.

**Store with async loading.** The template has no HTTP package; install it once: `npx elm install elm/http`.

`src/Store/Invoices.elm`:
```elm
module Store.Invoices exposing (Invoice, Model, Msg(..), Status(..), init, update)

import Http
import Json.Decode as D exposing (Decoder)


type alias Invoice =
    { id : String, customer : String, amount : Float }


type Status
    = Idle
    | Loading
    | Succeeded
    | Failed String


type alias Model =
    { items : List Invoice, status : Status }


init : Model
init =
    { items = [], status = Idle }


type Msg
    = Fetch
    | Fetched (Result Http.Error (List Invoice))


update : Msg -> Model -> ( Model, Cmd Msg )
update msg model =
    case msg of
        Fetch ->
            ( { model | status = Loading }
            , Http.get { url = "/api/invoices", expect = Http.expectJson Fetched (D.list decoder) }
            )

        Fetched (Ok items) ->
            ( { model | items = items, status = Succeeded }, Cmd.none )

        Fetched (Err err) ->
            ( { model | status = Failed (errorText err) }, Cmd.none )


decoder : Decoder Invoice
decoder =
    D.map3 Invoice (D.field "id" D.string) (D.field "customer" D.string) (D.field "amount" D.float)


errorText : Http.Error -> String
errorText err =
    case err of
        Http.BadStatus code ->
            "HTTP " ++ String.fromInt code

        _ ->
            "network error"
```

Wire the store in (the same places `Store.Table` uses):
- `src/Effect.elm`: `import Store.Invoices as Invoices`, add `| Invoices Invoices.Msg` to `Effect`, and `Invoices m -> Invoices m` in `map`.
- `src/Shared.elm`: import it and add `invoices : Invoices.Model`.
- `src/Main.elm`:
```elm
import Pages.Invoices
import Store.Invoices as Invoices

-- Model:   , invoices : Invoices.Model
-- init:    , invoices = Invoices.init
-- shared:  , invoices = model.invoices
-- Msg:     | InvoicesMsg Invoices.Msg            (store results)
--          | InvoicesPageMsg Pages.Invoices.Msg  (page clicks)

-- update:
        InvoicesMsg m ->
            applyEffect identity (Effect.Invoices m) model

        InvoicesPageMsg m ->
            applyEffect InvoicesPageMsg (Pages.Invoices.update m) model

-- applyEffect:
        Effect.Invoices m ->
            let
                ( invoices, cmd ) =
                    Invoices.update m model.invoices
            in
            ( { model | invoices = invoices }, Cmd.map InvoicesMsg cmd )

-- enterRoute (load the first time the page is shown), before the final else:
    else if model.route == Route.Invoices && model.invoices.status == Invoices.Idle then
        applyEffect identity (Effect.Invoices Invoices.Fetch) model

-- page:
        Route.Invoices ->
            Html.map InvoicesPageMsg (Pages.Invoices.view sh)
```

**7. The page** `src/Pages/Invoices.elm` (no local state, so no `Model`; like `Pages.Table`):
```elm
module Pages.Invoices exposing (Msg, update, view)

import Components.Buttons as B
import Components.Icon as Icon
import Components.Spinner as S
import Effect exposing (Effect)
import Html exposing (Html)
import I18n
import Intl
import Pages.Section exposing (pageShell)
import Shared exposing (Shared)
import Store.Invoices as Invoices


type Msg
    = Reload


update : Msg -> Effect Msg
update msg =
    case msg of
        Reload ->
            Effect.Invoices Invoices.Fetch


view : Shared -> Html Msg
view shared =
    let
        tr =
            I18n.page "invoices" shared.i18n

        inv =
            shared.invoices

        row i =
            Html.li [] [ Html.text (i.customer ++ ": " ++ Intl.fixed tr.lang 2 i.amount) ]
    in
    pageShell (tr.t "title")
        (Just (tr.t "intro"))
        [ B.button [ B.icon Icon.Download, B.onClick Reload, B.loading (inv.status == Invoices.Loading) ] [ Html.text (tr.t "reload") ]
        , case inv.status of
            Invoices.Loading ->
                S.spinner [ S.label (tr.t "common:loading") ]

            Invoices.Failed e ->
                Html.p [] [ Html.text (tr.tp "failed" [ ( "error", e ) ]) ]

            _ ->
                Html.ul [] (List.map row (List.sortWith (\a b -> Intl.compare tr.lang a.customer b.customer) inv.items))
        ]
```
`pageShell` gives you the standard container and the `<h1>`. Every page needs an `<h1>`. Format numbers and dates and sort text with `Intl` (Æ Ø Å sort correctly per language), never by hand. For thousands of rows, follow `Store/Table.elm` (sort/filter in `update`, keep the result) and `Components.Table.dataTable`.

Toasts and the overlay: return `Effect.toast Ui.Success text`, `Effect.Ui (Ui.ShowOverlay text)` / `Effect.Ui Ui.HideOverlay` (`import Store.Ui as Ui`); see `Pages/Spinner.elm`. A store cannot show a toast itself: `Store.Table.update` returns an `Outcome` that `Main.applyEffect` turns into a toast in the current language. Do the same if the store result should be toasted.

**8. New components (optional).** Put them in `src/Components/<Name>.elm` with options like the existing ones, plus `<Name>.css` imported in `src/main.js` (before `styles/surfaces.css`). Use only the design system CSS variables (`var(--primary)`, `var(--radius-lg)`, …), never hard-coded colours. Don't edit the component CSS files that came from the design system, because the next scaffold overwrites them. Put new styles in your own files or in `src/styles/app.css`.

**9. Tests** in `tests/InvoicesTest.elm` (module name = file name, expose `suite`). Test the store the way `tests/StoresTest.elm` does:
```elm
module InvoicesTest exposing (suite)

import Expect
import Store.Invoices as Invoices exposing (Msg(..), Status(..))
import Test exposing (Test, describe, test)


suite : Test
suite =
    describe "Store.Invoices"
        [ test "fetch sets loading, the result fills items" <|
            \_ ->
                let
                    ( loading, _ ) =
                        Invoices.update Fetch Invoices.init

                    ( done, _ ) =
                        Invoices.update (Fetched (Ok [ { id = "1", customer = "Ås AS", amount = 1200 } ])) loading
                in
                Expect.equal ( loading.status, done.status, List.length done.items ) ( Loading, Succeeded, 1 )
        ]
```
Test validators like `tests/FormsLogicTest.elm`, and views with `Test.Html.Query` like `tests/ComponentsTest.elm`. `I18nTest.sample Nb` gives you texts for tests.

**10. Check:** run `npm test` and `npm run build`. `elm make` is the type check: a missing `case` branch, a wrong type or a missing import fails the build. Unused imports do not.

**Checklist:** `Pages/Invoices.elm` + 3 language files · `menu.<key>` ×3 · Home `desc.<key>` ×3 · `Route` (type, `all`, `toPath`) · `Navigation.nav` · `Main.elm` (`Msg`, `update`, `page`, and `Pages`/`initPages` if the page has a `Model`) · store + `Effect`/`Shared`/`Main` (if needed) · tests.

### Hide or remove a page

The menu (`Navigation.nav`) and the URLs (`Route.all`) are separate lists, so you can hide one without the other:

| Goal | Do this |
|---|---|
| **Remove from menu and URL** (keep the code) | Remove the entry from `nav` in `src/Navigation.elm` **and** the route from `all` in `src/Route.elm`. The menu item and home card disappear, and the URL shows the home page (`fromUrl` falls back to `Home`). Keep the constructor, so the code still compiles. |
| **Hide from menu but keep the URL working** (e.g. a link from an email or a page under construction) | Remove the entry from `nav` only. The route still parses because it is in `Route.all`. No menu item is highlighted on that page, and it has no home card. |
| **Hide a whole dropdown group** | Delete the `Group "content" [ … ]` entry from `nav`. Its pages still open by URL unless you also remove them from `Route.all`. |
| **Delete permanently** | Remove the constructor from `type Route`, `all` and `toPath`, then run `npm run build`: the compiler lists every place that still uses it (`Navigation.nav`, `Main.elm` `Msg`/`update`/`page`/`Pages`/`enterRoute`). Delete `src/Pages/<Name>.elm` and `src/Pages/<Name>/`, `menu.<key>` in the 3 common locale files, `desc.<key>` in the 3 Home files, and the store with its `Effect`, `Shared` and `Main` entries if no other page uses it. Then run `npm test && npm run build`. |
| **Hide one page per environment / feature flag** | Not built in: Elm can't read `import.meta.env`, and `nav` is a constant. Pass a flag from `src/main.js` (e.g. `showInvoices: import.meta.env.VITE_SHOW_INVOICES === 'true'`), decode it in `flagsDecoder` in `Main.elm`, put it in `Shared`, and turn `nav` into a function that filters on it (used by `Components/Header.elm` and `allPages`, which the Home page uses). Set `VITE_SHOW_INVOICES=true` in `.env.local`. |

The Home page links to `Route.Colors` and `Route.Buttons` from its hero buttons. If you delete those routes, update `src/Pages/Home.elm` too (the compiler will tell you).
