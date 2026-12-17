---
name: blazor-from-design
description: Create a Blazor WebAssembly (.NET 10, standalone, Razor components, C# stores, i18next-style JSON i18n, bUnit + xUnit) application from a design system made by the creating-design-system skill (a design-systems/<slug>/ folder or its index.html). Use when the user wants to scaffold or generate a Blazor / Blazor WASM / C# single-page app that implements the components, tokens and styles of an existing design system.
---

# Blazor from design

The app is a **prebuilt, tested template**. A script fills it with the brand. **Do not write components, pages, stores or translations by hand.** They already exist, with tests.

`S=.claude/skills/blazor-from-design/scripts`. Input: `design-systems/<slug>/`, which must contain `index.html`. `tokens.json` is used when present. Output: `blazor-apps/<slug>/` unless the user names another folder. Needs Node 22+ (for the scripts) and the **.NET 10 SDK** (the template targets `net10.0`; `global.json` pins the SDK to 10.0.x). Check with `dotnet --list-sdks`. If no 10.0 SDK is listed, recommend that the user installs it (https://dotnet.microsoft.com/download/dotnet/10.0, or `curl -sSL https://dot.net/v1/dotnet-install.sh | bash -s -- --channel 10.0` on macOS/Linux, `winget install Microsoft.DotNet.SDK.10` on Windows) and continue once it's there; the scripts stop with the same advice. Only if the user can't install it: add `--docker` to both scripts to restore, build, test and publish in `mcr.microsoft.com/dotnet/sdk:10.0` (build output in a Docker volume).

## Steps
0. **Is this a dockerized environment**: If there is a docker-compose.yml in the folder pointed to, create a new folder ./workspace-frontend. The application should be created in this folder, in a dockerized environment (proven setup, as in `blazor-apps/uc-no/docker-compose.yml`):
   - **Image and command:** `mcr.microsoft.com/dotnet/sdk:10.0`, `dotnet restore && dotnet watch --project src --non-interactive run --no-launch-profile --urls http://0.0.0.0:<port>`. Use `--no-launch-profile` because launchSettings binds to localhost only. Set `DOTNET_USE_POLLING_FILE_WATCHER=1`, `DOTNET_WATCH_RESTART_ON_RUDE_EDIT=1` and `DOTNET_WATCH_SUPPRESS_LAUNCH_BROWSER=1`. Texts and design.config.json are compiled in, so a change makes `dotnet watch` rebuild and restart, which `--non-interactive` does without asking.
   - **Port:** 5080 is the default, but the aspmvc template and other apps use it too. Check first (`docker ps`, `lsof -i :5080`) and pick a free one (e.g. 5090). Use the same port inside and outside the container (`"5090:5090"`), and the same number in `--urls` and `.vscode/launch.json`.
   - **Output:** all build output and the NuGet cache go to **one** named volume through environment variables: `UseArtifactsOutput=true`, `ArtifactsPath=/artifacts`, `NUGET_PACKAGES=/artifacts/nuget`, volume `artifacts:/artifacts`. The tests read texts and config from embedded resources, so they need no source path.
   - **VS Code in the container:** tasks use `-c Release` (so they don't fight the dev server over the Debug output), and publish goes to `/artifacts/publish`, not into the project. `launch.json`: only a `blazorwasm` **attach** config with `url` (the dev server already runs; `launch` would start a second `dotnet run`), plus an optional `chrome` launch with `"browserLaunchLocation": "ui"` for JS/CSS. The C# runs in the browser on the host, not in the container.
   - **Extensions:** recommend only `ms-dotnettools.csharp` (container) and `ms-dotnettools.blazorwasm-companion` (runs on the host, needed for debugging from a container). Don't recommend C# Dev Kit: VS Code can install it from a different release channel than C# (e.g. C# 11.x needs the Dev Kit 11 pre-release), and then **both fail to start** ("C# Dev Kit version 11 or later is required") and there is no debugger. If debugging doesn't work, check *Output → C#* or the container's `~/.vscode-server/data/logs/*/exthost1/remoteexthost.log` for activation errors, then *Developer: Reload Window*.
   - **README:** document F5 (attach), the Shift+Alt+D DevTools fallback, and the Dev Kit channel rule. Add the compose service; the docker-frontend skill has the general rules.
1. **Scaffold + restore** (one call, ~10 s):
   `node $S/scaffold.mjs design-systems/<slug> blazor-apps/<slug> --install`
   It copies `template/` and splits the design system's own CSS into the matching files in `src/wwwroot/css/` (and `css/components/`), so corners, borders, surfaces, header and menu stay identical. It also writes `src/design.config.json` (colours, fonts, shape, menu labels, surfaces, table page sizes, languages, all CSS variables), copies the logo to `src/wwwroot/`, sets title and header indicator in `src/wwwroot/index.html`, writes the README and runs `dotnet restore`.
2. **Verify** (one call, ~1 min):
   `node $S/verify.mjs blazor-apps/<slug>`
   It builds (C# and every `.razor` file, warnings are errors), runs the xUnit + bUnit tests (units, every component family, every page in every language), publishes the trimmed WebAssembly app to `dist/`, serves `dist/wwwroot` and opens every route in headless Chrome through the Blazor router. It checks: app boots, theme colour applied, active menu item, no raw text keys, 10,000-row table with Norwegian sorting (ICU in the browser) and search, language switch without reload, form save disabled while invalid, translated errors while typing, form draft kept after leaving the page, dual list selector styled and working, board swimlanes with a keyboard move and lane collapse, modal + toast, tab keyboard navigation, SVG charts, mobile menu, no horizontal scroll, no console errors.
3. **Look once** at `blazor-apps/<slug>/_check-home.png` and compare it with `design-systems/<slug>/_check-desktop.png`. Fix only real differences:
   - **Brand values:** edit `src/design.config.json`. Base colours regenerate all 50–900 shades (`Theme/ThemeVars.cs`, rendered by the layout).
   - **Brand-only CSS:** add it to `src/wwwroot/css/theme.css`.
   - **App-only layout:** edit `src/wwwroot/css/app.css`.

   Rerun `verify.mjs` after any change.
4. **Brand texts (optional):** shared texts are in `src/I18n/locales/{nb,nn,en}.json`, page texts in `src/Pages/<Page>/{nb,nn,en}.json`. Change them only if the user asks, and always in all three languages (a test fails when the languages differ).
5. **Endpoints from REST API:** If the user points to a URL that returns Swagger/OpenAPI, add a page folder per resource (`src/Pages/<Name>/` with `<Name>Page.razor`, `<Name>Page.razor.cs` and `{nb,nn,en}.json`) with forms (`FormDefinition` + validator, `FormModel`) and tables (`<DataTable>` fed by a store in `src/Stores/<Name>/`), calling the endpoints through a typed `HttpClient` registered in `ServiceSetup.cs` (the API must allow CORS from the app's origin). Add the page to `Navigation.cs` and `tests/PageTests.cs`.

Done = verify shows no FAIL lines. Report the folder, how to run it (`dotnet watch --project src`, or F5 in VS Code), the brand values used, and anything that differs from the design system.

## Rules

- Change the look through `design.config.json` and `theme.css`, never by editing the generated CSS in `src/wwwroot/css/` (except `app.css` and `theme.css`). That CSS is regenerated from the design system on every scaffold.
- Pages use the components (`<Button>`, `<Panel>`, `<DataTable>`, `<GridCol>`, …), not hand-written component markup. The grid column is `<GridCol>` (`<Col>` is an HTML void element in Razor). Rich content goes in RenderFragment parameters (`<Footer>`, `<Actions>`, `<Filters>`).
- Page logic (data, validation, formatting, store calls) goes in the page's `<Page>Page.razor.cs`; the `.razor` file only renders. Shared state goes in `src/Stores/` (singletons with a `Changed` event; components call `Subscribe(store)`).
- Components and pages inherit `DsComponent` / `PageBase`. Every text goes through `T` (`T["key"]`, `T.T("key", ("n", 2))`, `T["common:actions.save"]`) with keys in all three JSON files; numbers, dates and sorting use `T.Culture` (ICU), never hand-formatting. Numbers in SVG/CSS use `N()` (invariant).
- Browser APIs Blazor can't reach go in `src/wwwroot/js/ds.js` (`window.ds.*`) and are called through `IJSRuntime`; keep it small.
- Improve the template itself (`template/`) only for bugs or features that every app should get. After such a change, run `node $S/scaffold.mjs design-systems/<any> .claude/skills/blazor-from-design/template` to refresh its default CSS/config, then scaffold and verify one app. Delete `template/dist`, `template/**/bin`, `template/**/obj` and `template/_check-*.png` afterwards.
- If the design system wasn't made by creating-design-system (no `/* ===== … ===== */` section markers), the scaffold still copies its `:root` variables and CSS into `global.css`. Check the screenshot carefully.
- The full requirements, and where each one is implemented: `references/spec.md`.
