---
name: elm-from-design
description: Create an Elm 0.19 (Browser.application, Vite + vite-plugin-elm, store modules, i18next-style JSON i18n, elm-test) application from a design system made by the creating-design-system skill (a design-systems/<slug>/ folder or its index.html). Use when the user wants to scaffold or generate an Elm app that implements the components, tokens and styles of an existing design system.
---

# Elm from design

The app is a **prebuilt, tested template**. A script fills it with the brand. **Do not write components, pages, stores or translations by hand.** They already exist, with tests.

`S=.claude/skills/elm-from-design/scripts`. Input: `design-systems/<slug>/`, which must contain `index.html`. `tokens.json` is used when present. Output: `elm-apps/<slug>/` unless the user names another folder.

## Steps
0. **Is this a dockerized environment**: If there is a docker-compose.yml in the folder pointed to, create a new folder ./workspace-frontend. The application should be created in this folder, in a dockerized environment (a `node:22` image; `npm install` installs the Elm compiler, elm-test and Vite; `npm run dev -- --host 0.0.0.0`). Add it to the compose file. Prepare for debugging in VS Code inside the container, with files for launch, tasks, extensions (`elmtooling.elm-ls-vscode`), claude.
1. **Scaffold + install** (one call, ~10 s; the first run on a machine also downloads the Elm packages):
   `node $S/scaffold.mjs design-systems/<slug> elm-apps/<slug> --install`
   It copies `template/` and splits the design system's own CSS into the matching component CSS files, so corners, borders, surfaces, header and menu stay identical. It also writes `src/design.config.json` (colours, fonts, shape, menu labels, surfaces, table page sizes, languages, all CSS variables), copies the logo, runs `npm install` and compiles once to fetch the Elm packages.
2. **Verify** (one call, ~20 s):
   `node $S/verify.mjs elm-apps/<slug>`
   It runs `elm make` + `vite build` (the type check), `elm-test` (71 logic and view tests), checks that nb, nn and en have the same i18n keys, then opens every route in headless Chrome. It checks: theme colour applied, active menu item, no raw i18n keys on screen, menu navigation without reload, 10,000-row table loaded and sorted the Norwegian way, language switch, form save disabled while invalid, translated field errors, dual list selector styled and working, board swimlanes with a keyboard move and lane collapse, modal open/close with toast, tab keyboard navigation, mobile menu, no horizontal scroll, no console errors.
3. **Look once** at `elm-apps/<slug>/_check-home.png` and compare it with `design-systems/<slug>/_check-desktop.png`. Fix only real differences:
   - **Brand values:** edit `src/design.config.json`. Base colours regenerate all 50–900 shades at runtime.
   - **Brand-only CSS:** add it to `src/styles/theme.css`.
   - **App-only layout:** edit `src/styles/app.css`.

   Rerun `verify.mjs` after any change.
4. **Brand texts (optional):** shared texts are in `src/i18n/locales/{nb,nn,en}.json`, page texts in `src/Pages/<Page>/{nb,nn,en}.json`. Change them only if the user asks, and always in all three languages.
5. **Endpoints from a REST API:** If the user points to a URL that returns Swagger/OpenAPI, create pages with forms and tables that use the referenced endpoints (`elm/http` + JSON decoders, data through a store like `Store/Table.elm`). Follow the "Add a new page" steps in the app's `README.md` (`Pages/<Page>.elm` + 3 language files, `menu.<key>`, Home `desc.<key>`, `Route` (type, `all`, `toPath`), `Navigation.nav`, `Main.elm` wiring, a `Store/<Name>.elm` with an `Effect` per resource, loaded in `enterRoute`).

Done = verify shows no FAIL lines. Report the folder, how to run it (`npm run dev`), the brand values used, and anything that differs from the design system.

## Rules

- Change the look through `design.config.json` and `theme.css`, never by editing the generated component CSS (`src/Components/*.css`). That CSS is regenerated from the design system on every scaffold.
- Improve the template itself (`template/`) only for bugs or features that every app should get. After such a change, run `node $S/scaffold.mjs design-systems/<any> .claude/skills/elm-from-design/template` to refresh its default CSS/config, then scaffold and verify one app. Delete `template/node_modules`, `template/elm-stuff` and `template/dist` afterwards.
- If the design system wasn't made by creating-design-system (no `/* ===== … ===== */` section markers), the scaffold still copies its `:root` variables and CSS into `global.css`. Check the screenshot carefully.
- The Elm Architecture only: shared state lives in the store modules in `src/Store/` (pure `update` functions), page-local state in the page's `Model`. Pages talk to stores, toasts, the overlay and navigation by returning an `Effect` (`src/Effect.elm`); `Main.elm` applies it. Page rules (validation, data) go in `src/Pages/<Page>/Logic.elm` with tests in `tests/`; the page module only renders and updates.
- Every new text goes through `I18n.page "<page>"` / `I18n.t` with keys in all three JSON files; numbers, dates and sorting go through `src/Intl.elm`, never hand-formatted.
- JavaScript is limited to `src/main.js`: CSS imports, flags (config + texts), and the ports in `src/Ports.elm` (theme variables, `<html lang>`, clipboard, download, scroll) plus the `<dialog>` sync. Add a port only for what Elm cannot do.
- The app's `README.md` comes from `template/README.md`; the scaffold fills `{{NAME}}` and `{{SOURCE}}`. It has a developer guide (add a page from route to state, hide/remove a page). If you change routing (`Route.elm`, `Navigation.elm`), the page wiring in `Main.elm`, `Effect.elm`, `Shared.elm`, the store layout, `I18n.page` or `Form.elm` in the template, update that guide too.
- The full requirements, and where each one is implemented: `references/spec.md`.
