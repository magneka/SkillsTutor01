# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A workspace for developing **Claude Code skills** that turn a website's look into a design system and then into working apps. The tracked source is almost entirely under `.claude/skills/`. Generated output (`design-systems/`, `react-apps/`, `vue-apps/`, `svelte-apps/`, `angular-apps/`, `rust-apps/`, `aspmvc-apps/`, `blazor-apps/`) is gitignored. These folders hold sample runs (currently `uc-no`) that you can use to test skill changes.

`Oppgaver/Oppdrag.txt` is the original assignment, written in Norwegian: build a React framework and component library in the colours and fonts of uc.no, with multi-language support and large tables sorted by locale-specific rules.

## Pipeline

1. `creating-design-system`: `extract.mjs <url>` uses headless Chrome over CDP to write a draft `tokens.json`. You fix the tokens by hand, then `build.mjs` and `validate.mjs` produce `design-systems/<slug>/index.html`, a single self-contained file. Its CSS is split into `/* ===== … ===== */` sections. The components, grid and JS live in `assets/` (`base.css`, `components.js`, `template.html`) and are shared by every design system.
2. `<framework>-from-design` (react, vue, svelte, angular, rustwasm, aspmvc, blazor) all share the same shape:
   - `template/` is a prebuilt, tested app.
   - `scripts/scaffold.mjs <design-system-dir> <out-dir> --install` copies the template and splits the design system's CSS sections into the matching component CSS files. It also writes `design.config.json` (colours, fonts, shape, menu, surfaces, languages, CSS vars) and copies the logo.
   - `scripts/verify.mjs <app-dir>` type-checks/builds and runs the unit tests. It then opens every route in headless Chrome and checks the theme, the 10,000-row table with Norwegian sorting, language switching, form validation, the dual list, the mobile menu, horizontal scroll and console errors. It writes `_check-home.png` and `_check-panels.png`. Done means no FAIL lines.
   - `references/spec.md` maps each requirement to where it is implemented.
3. `docker-frontend` adds a dev-only `docker compose` setup and attach-to-container VS Code config to an existing app.

## Conventions that span skills

- **Skills generate code; don't hand-write it.** Brand changes go in `design.config.json` / `tokens.json` first, then `theme.css`. Never edit the generated component CSS, because the next scaffold overwrites it.
- **Change a template only for bugs or features every app should get.** After you change one, refresh the template's default CSS/config with `node .claude/skills/<skill>/scripts/scaffold.mjs design-systems/<any> .claude/skills/<skill>/template`, then scaffold and verify one app. For blazor, also delete `template/dist`, `template/**/bin`, `template/**/obj` and `template/_check-*.png` afterwards.
- **`scripts/lib/cdp.mjs` is duplicated, byte-identical, in all 8 skills.** Each skill must stay self-contained, so if you change it, copy the change to every skill.
- **i18n:** every app ships `nb`, `nn` and `en`. Shared texts are in `i18n/locales/`, page texts in `pages/<Page>/{nb,nn,en}.json`. Always edit all three; the .NET tests fail when they differ.
- **Docker variants:** if the target folder has a `docker-compose.yml`, the app goes in `./workspace-frontend`. All build output and caches go to one named volume, set through env vars (`UseArtifactsOutput`/`ArtifactsPath`/`NUGET_PACKAGES` for .NET, `CARGO_TARGET_DIR` for Rust). Don't mount a volume per `bin`/`obj`. Port 5080 is the default for both .NET templates, so check for conflicts.
- `_previous/SKILL.md.orig` keeps an earlier version of a skill for comparison. It is not loaded.

## Commands

Scripts need Node 22+ and a local Chrome or Edge. The chrome-devtools MCP (`.mcp.json`) is the fallback for extraction.

```bash
S=.claude/skills/react-from-design/scripts      # or vue/svelte/angular/rustwasm/aspmvc/blazor
node $S/scaffold.mjs design-systems/uc-no react-apps/uc-no --install
node $S/verify.mjs react-apps/uc-no

D=.claude/skills/creating-design-system/scripts
node $D/extract.mjs https://uc.no design-systems/uc-no
node $D/build.mjs design-systems/uc-no && node $D/validate.mjs design-systems/uc-no
```

Inside a generated app:
- JS apps (react/vue/svelte): `npm run dev`, `npm run build`, `npm test` (Vitest), and `npx vitest run <file-or-pattern>` for a single test. Angular uses `ng serve` and `ng test --watch=false`.
- .NET apps (aspmvc/blazor): `dotnet watch --project src` and `dotnet test`. For a single test, run `dotnet test --filter "FullyQualifiedName~<Name>"`. `global.json` pins SDK 10.0.x. Without it, the aspmvc scripts fall back to Docker automatically; blazor needs `--docker`.
