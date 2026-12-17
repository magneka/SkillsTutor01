---
name: rustwasm-from-design
description: Create a Rust + WebAssembly application with Yew (Trunk, yew-router, reducer stores, JSON i18n, wasm-bindgen-test) from a design system made by the creating-design-system skill (a design-systems/<slug>/ folder or its index.html). Use when the user wants to scaffold or generate a Rust/WASM/Yew app that implements the components, tokens and styles of an existing design system.
---

# Rust/WASM (Yew) from design

The app is a **prebuilt, tested template**. A script fills it with the brand. **Do not write components, pages, stores or translations by hand.** They already exist, with tests.

`S=.claude/skills/rustwasm-from-design/scripts`. Input: `design-systems/<slug>/`, which must contain `index.html`. `tokens.json` is used when present. Output: `rust-apps/<slug>/` unless the user names another folder.

## Steps
0. **Is this a dockerized environment**: If there is a docker-compose.yml in the folder pointed to, create a new folder ./workspace-frontend. The application should be created in this folder, in a dockerized environment (a `rust` image with `rustup target add wasm32-unknown-unknown`, `cargo install trunk --locked`, `trunk serve --address 0.0.0.0`). Add it to the compose file.
1. **Scaffold + install** (one call; ~5 s when the tools exist, a few minutes the first time on a machine):
   `node $S/scaffold.mjs design-systems/<slug> rust-apps/<slug> --install`
   It copies `template/` and splits the design system's own CSS into the matching component CSS files, so corners, borders, surfaces, header and menu stay identical. It also writes `src/design.config.json` (colours, fonts, shape, menu labels, surfaces, table page sizes, languages, all CSS variables), copies the logo and sets the crate name. `--install` installs the Rust version pinned in `rust-toolchain.toml` (with the wasm32 target), `trunk` if missing and `wasm-bindgen-test-runner` at the exact `wasm-bindgen` version in `Cargo.lock`, then runs `cargo fetch`. It never changes the user's default toolchain.
2. **Verify** (one call, ~75 s cold, ~25 s warm):
   `node $S/verify.mjs rust-apps/<slug>`
   It runs `trunk build --release` (the type check), `cargo test` (83 logic and render tests in Node), then opens every route in headless Chrome. It checks: theme colour applied, active menu item, menu navigation without reload, 10,000-row table loaded and sorted the Norwegian way, language switch, form save disabled while invalid, translated field errors, dual list selector styled and working, board swimlanes with a keyboard move and lane collapse, modal open/close with toast, tab keyboard navigation, mobile menu, no horizontal scroll, no console errors.
3. **Look once** at `rust-apps/<slug>/_check-home.png` and compare it with `design-systems/<slug>/_check-desktop.png`. Fix only real differences:
   - **Brand values:** edit `src/design.config.json`. Base colours regenerate all 50–900 shades at runtime.
   - **Brand-only CSS:** add it to `src/styles/theme.css`.
   - **App-only layout:** edit `src/styles/app.css`.

   Rerun `verify.mjs` after any change.
4. **Brand texts (optional):** shared texts are in `src/i18n/locales/{nb,nn,en}.json`, page texts in `src/pages/<page>/{nb,nn,en}.json`. Change them only if the user asks, and always in all three languages.

Done = verify shows no FAIL lines. Report the folder, how to run it (`trunk serve --open`), the brand values used, and anything that differs from the design system.

## Rules

- Change the look through `design.config.json` and `theme.css`, never by editing the generated component CSS. That CSS is regenerated from the design system on every scaffold.
- Improve the template itself (`template/`) only for bugs or features that every app should get. After such a change, run `node $S/scaffold.mjs design-systems/<any> .claude/skills/rustwasm-from-design/template` to refresh its default CSS/config, then scaffold and verify one app. Delete `template/target` and `template/dist` afterwards.
- If the design system wasn't made by creating-design-system (no `/* ===== … ===== */` section markers), the scaffold still copies its `:root` variables and CSS into `global.css`. Check the screenshot carefully.
- Yew function components and hooks only (`#[function_component]`, `use_state`, `use_reducer`, `use_context`, `use_effect_with`). Shared state goes in a `Reducible` store in `src/stores/`, never in globals. Page rules (validation, data, formatting) go in the page's `logic.rs` with tests; `mod.rs` only renders.
- Every new text goes through `use_t`/`use_common` with keys in all three JSON files; numbers, dates and sorting go through `src/intl.rs` (the browser's `Intl`), never hand-formatted.
- Keep `wasm-bindgen` pinned (`=x.y.z` in Cargo.toml). If you bump it, the test runner must be reinstalled at the same version (`--install` does it).
- The app's `README.md` comes from `template/README.md`; the scaffold fills `{{NAME}}` and `{{SOURCE}}`. It has a developer guide (add a page from route to state, hide/remove a page). If you change routing (`navigation.rs`, `routes.rs`), the store layout (`stores/mod.rs`), `use_t` or `use_form` in the template, update that guide too.
- The full requirements, and where each one is implemented: `references/spec.md`.
