---
name: svelte-from-design
description: Create a Svelte 5 (Vite + TypeScript + rune stores + i18next) application from a design system made by the creating-design-system skill (a design-systems/<slug>/ folder or its index.html). Use when the user wants to scaffold or generate a Svelte app that implements the components, tokens and styles of an existing design system.
---

# Svelte from design

The app is a **prebuilt, tested template**. A script fills it with the brand. **Do not write components, pages, stores or translations by hand.** They already exist, with tests.

`S=.claude/skills/svelte-from-design/scripts`. Input: `design-systems/<slug>/`, which must contain `index.html`. `tokens.json` is used when present. Output: `svelte-apps/<slug>/` unless the user names another folder.

## Steps
0. **Is this a dockerized enironment**: If there is a docker-compose.yml in the folder pointed to, create a new folder ./workspace-frontend. The application should be created in this folder, in a dockerized environment.  Add it to the compose file.
1. **Scaffold + install** (one call, ~20 s):
   `node $S/scaffold.mjs design-systems/<slug> svelte-apps/<slug> --install`
   It copies `template/` and splits the design system's own CSS into the matching component CSS files, so corners, borders, surfaces, header and menu stay identical. It also writes `src/design.config.json` (colours, fonts, shape, menu labels, surfaces, table page sizes, languages, all CSS variables), copies the logo, and runs `npm install`.
2. **Verify** (one call, ~30 s):
   `node $S/verify.mjs svelte-apps/<slug>`
   It runs svelte-check, builds, runs the unit tests, then opens every route in headless Chrome. It checks: theme colour applied, active menu item, 10,000-row table loaded, language switch, form save disabled while invalid, dual list selector styled and working, board swimlanes with a keyboard move and lane collapse, mobile menu, no horizontal scroll, no console errors.
3. **Look once** at `svelte-apps/<slug>/_check-home.png` and compare it with `design-systems/<slug>/_check-desktop.png`. Fix only real differences:
   - **Brand values:** edit `src/design.config.json`. Base colours regenerate all 50–900 shades at runtime.
   - **Brand-only CSS:** add it to `src/styles/theme.css`.
   - **App-only layout:** edit `src/styles/app.css`.

   Rerun `verify.mjs` after any change.
4. **Brand texts (optional):** shared texts are in `src/lib/i18n/locales/{nb,nn,en}.json`, page texts in `src/pages/<Page>/{nb,nn,en}.json`. Change them only if the user asks, and always in all three languages.

Done = verify shows no FAIL lines. Report the folder, how to run it (`npm run dev`), the brand values used, and anything that differs from the design system.

## Rules

- Change the look through `design.config.json` and `theme.css`, never by editing the generated component CSS. That CSS is regenerated from the design system on every scaffold.
- Improve the template itself (`template/`) only for bugs or features that every app should get. After such a change, run `node $S/scaffold.mjs design-systems/<any> .claude/skills/svelte-from-design/template` to refresh its default CSS/config, then scaffold and verify one app.
- If the design system wasn't made by creating-design-system (no `/* ===== … ===== */` section markers), the scaffold still copies its `:root` variables and CSS into `global.css`. Check the screenshot carefully.
- Svelte 5 runes only (`$state`, `$derived`, `$props`, snippets, `onclick`). No `export let`, `$:`, `<slot>` or `on:` in new code.
- The app's `README.md` comes from `template/README.md`; the scaffold fills `{{NAME}}` and `{{SOURCE}}`. It has a developer guide (add a page from route to state, hide/remove a page). If you change routing (`navigation.ts`, `routes.ts`, `lib/router/`), the store layout (`lib/stores/`), `pageText` or `createForm` in the template, update that guide too.
- The full requirements, and where each one is implemented: `references/spec.md`.
