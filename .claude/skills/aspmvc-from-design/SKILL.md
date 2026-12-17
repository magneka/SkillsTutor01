---
name: aspmvc-from-design
description: Create an ASP.NET Core MVC (.NET 10 LTS, Razor views, tag helpers, server-side table/forms/i18n, vanilla JS, xUnit) application from a design system made by the creating-design-system skill (a design-systems/<slug>/ folder or its index.html). Use when the user wants to scaffold or generate an ASP.NET / ASP.NET Core MVC / C# / .NET web app that implements the components, tokens and styles of an existing design system.
---

# ASP.NET Core MVC from design

The app is a **prebuilt, tested template**. A script fills it with the brand. **Do not write components, pages, stores or translations by hand.** They already exist, with tests.

`S=.claude/skills/aspmvc-from-design/scripts`. Input: `design-systems/<slug>/`, which must contain `index.html`. `tokens.json` is used when present. Output: `aspmvc-apps/<slug>/` unless the user names another folder. Needs Node 22+ (for the scripts) and either the .NET 10 SDK or a running Docker: without a local .NET 10 SDK the scripts restore, build, test and run the app in `mcr.microsoft.com/dotnet/sdk:10.0` automatically (`--docker` forces it), with the build output in a Docker volume, not in the project.

## Steps
0. **Is this a dockerized environment**: If there is a docker-compose.yml in the folder pointed to, create a new folder ./workspace-frontend. The application should be created in this folder, in a dockerized environment: the `mcr.microsoft.com/dotnet/sdk:10.0` image, `dotnet restore && dotnet watch --project src --non-interactive --no-hot-reload run --no-launch-profile` with `ASPNETCORE_URLS=http://0.0.0.0:5080` and `DOTNET_USE_POLLING_FILE_WATCHER=1`. Use `--no-hot-reload` because texts and design.config.json are read at startup, so a change must restart the app. Use `--no-launch-profile` because launchSettings binds to localhost only. All build output and the NuGet cache go to **one** named volume through environment variables: `UseArtifactsOutput=true`, `ArtifactsPath=/artifacts`, `NUGET_PACKAGES=/artifacts/nuget`, volume `artifacts:/artifacts`. The tests find `src/` through a build-time path, so this works. Add it to the compose file. In VS Code inside the container (C# Dev Kit), debug by attaching to the `DesignSystem` process. The template's `.vscode/` is the starting point. The docker-frontend skill has the general rules.
1. **Scaffold + restore** (one call, ~5 s):
   `node $S/scaffold.mjs design-systems/<slug> aspmvc-apps/<slug> --install`
   It copies `template/` and splits the design system's own CSS into the matching files in `src/wwwroot/css/` (and `css/components/`), so corners, borders, surfaces, header and menu stay identical. It also writes `src/design.config.json` (colours, fonts, shape, menu labels, surfaces, table page sizes, languages, all CSS variables), copies the logo to `src/wwwroot/`, writes the README and runs `dotnet restore` (locally, or in Docker).
2. **Verify** (one call, ~30 s):
   `node $S/verify.mjs aspmvc-apps/<slug>`
   It builds (C# and every Razor view), runs the xUnit tests (units, tag helper render tests, every page in every language), then starts the app and opens every route in headless Chrome. It checks: theme colour applied, active menu item, no raw text keys, 10,000-row table with Norwegian sorting and server-side search, language switch, form save disabled while invalid, live translated errors, form draft kept after leaving the page, dual list selector styled and working, board swimlanes with a keyboard move (kept on the server) and lane collapse, modal + toast, tab keyboard navigation, mobile menu, no horizontal scroll, no console or server errors.
3. **Look once** at `aspmvc-apps/<slug>/_check-home.png` and compare it with `design-systems/<slug>/_check-desktop.png`. Fix only real differences:
   - **Brand values:** edit `src/design.config.json`. Base colours regenerate all 50–900 shades on the server (restart the app).
   - **Brand-only CSS:** add it to `src/wwwroot/css/theme.css`.
   - **App-only layout:** edit `src/wwwroot/css/app.css`.

   Rerun `verify.mjs` after any change.
4. **Brand texts (optional):** shared texts are in `src/I18n/locales/{nb,nn,en}.json`, page texts in `src/Features/<Page>/{nb,nn,en}.json`. Change them only if the user asks, and always in all three languages (a test fails when the languages differ).
5. **Endpoints from REST API:** If the user points to a URL that returns Swagger/OpenAPI, add a feature folder per resource (`src/Features/<Name>/` with controller, view and `{nb,nn,en}.json`) with forms (`FormDefinition` + validator, `data-live-form`) and tables (`<ds-data-table>`), calling the endpoints through a typed `HttpClient` registered in `Program.cs`. Follow the "Add a new page" steps in the app's `README.md` (feature folder with controller + view + 3 language files, `menu.<key>`, Home `desc.<key>`, `Nav` in `Navigation.cs`, a typed `HttpClient` service per resource registered in `Program.cs`, tests).

Done = verify shows no FAIL lines. Report the folder, how to run it (`dotnet watch --project src`, or F5 in VS Code), the brand values used, and anything that differs from the design system.

## Rules

- Change the look through `design.config.json` and `theme.css`, never by editing the generated CSS in `src/wwwroot/css/` (except `app.css` and `theme.css`). That CSS is regenerated from the design system on every scaffold.
- Pages use the tag helpers (`<ds-button>`, `<ds-panel>`, `<ds-data-table>`, …), not hand-written component markup. Bound attributes that are not strings need a value: `icon-only="true"`, `g="4"`. Optional string attributes treat `""` as "not set".
- Page logic (data, validation, formatting) goes in the feature folder's C# (`<Page>Controller.cs`, `ProfileForm.cs`, …); the `.cshtml` only renders. Shared server state goes in `src/Stores/` (table store = singleton, form drafts and the board = session).
- Every text goes through `Texts` (`Text.Page("ns")["key"]`, `t.T("key", new { n })`) with keys in all three JSON files; numbers, dates and sorting use `Texts.Culture` (ICU), never hand-formatting. Numbers in SVG/CSS use `Html.N()` (invariant).
- Behaviour is progressive enhancement: everything posts and links without JavaScript; `src/wwwroot/js/components/*.js` adds the rest. Every POST is protected by antiforgery (global filter); forms include `@Html.AntiForgeryToken()`.
- Improve the template itself (`template/`) only for bugs or features that every app should get. After such a change, run `node $S/scaffold.mjs design-systems/<any> .claude/skills/aspmvc-from-design/template` to refresh its default CSS/config, then scaffold and verify one app. Delete `template/**/bin`, `template/**/obj` and `template/_check-*.png` afterwards.
- If the design system wasn't made by creating-design-system (no `/* ===== … ===== */` section markers), the scaffold still copies its `:root` variables and CSS into `global.css`. Check the screenshot carefully.
- The app's `README.md` comes from `template/README.md`; the scaffold fills `{{NAME}}` and `{{SOURCE}}`. It has a developer guide (add a page from route to state, hide/remove a page). If you change routing (`Navigation.cs`, controller route attributes, the view locations in `Program.cs`), the stores in `src/Stores/`, `Texts`/`TextCatalog` or the form helpers (`FormStore.cs`, `LiveValidation.cs`) in the template, update that guide too.
- The full requirements, and where each one is implemented: `references/spec.md`.
