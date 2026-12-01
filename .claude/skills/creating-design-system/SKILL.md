---
name: creating-design-system
description: Create a design system (tokens, Bootstrap-style grid, components, documentation page) as one self-contained HTML file, optionally matching the colours, fonts, menu and logo of a given website. Use when the user wants to build, scaffold or define a new design system or style guide, or "make a design system from <url>".
---

# Creating a design system

Scripts do the heavy lifting. Your job is judgment: check the extracted brand values, fix the draft tokens, and confirm the result looks like the site. **Do not write the HTML, CSS or JS by hand.** Components, grid and behaviour live in `assets/` and are tested.

Paths: `S=.claude/skills/creating-design-system/scripts`. Output goes to `design-systems/<slug>/` in the project (one subfolder per design system): `index.html`, `tokens.json`, `logo.*`, `extract.json`, screenshots.

## With a reference website (the normal case)

1. **Extract** (one call, ~5 s, headless Chrome/Edge, no npm install):
   `node $S/extract.mjs <url> design-systems/<slug>`
   It reads computed styles, hovers the menu and a dropdown, grabs the logo (header and footer), checks fonts against Google Fonts, and writes a **draft `tokens.json`**. Its stdout summary is all you need. Don't open `extract.json` unless something is unclear.
2. **Look once** at `design-systems/<slug>/header.png` (header with dropdown open) to check the menu, logo and brand colours.
3. **Fix the draft** with small `Edit`s to `tokens.json`. Check these, in order:
   - `name`: the brand, not the page title.
   - `colors.primary / secondary / accent`: primary = main action/brand colour, secondary = dark structural colour, accent = distinct highlight. Prefer values from the summary's BUTTONS, LINKS, ROOT VARS and HEADER lines over the heuristic pick. `hero` = a light brand tint used for sections.
   - `surfaces` + `panel`: the site's section (band) and card backgrounds, from the summary's SURFACES lines. They become `.surface-N` classes, site-coloured panels and jumbotrons, and the default panel look. Drop leftovers (cookie banners, image overlays), keep at most 8, and give each a short `label`. If a band from SURFACES is missing, add it as `{ "kind": "band", "bg", "fg", "heading" }`.
   - `header.*`: must reproduce the menu: `fg`, `fontWeight`, `fontSize`, `transform`, `indicator` (`bar` | `underline` | `pill` | `box` | `none`), `indicatorColor`, `hoverBg/hoverFg`, `activeWeight/activeFg`, dropdown colours. Copy values from the summary's nav/hover/active/dropdown lines.
   - `layout`: where the site's main navigation lives. `top` (default) puts this page's sections in the header menu, styled like the site's menu. `left` is for sites with a vertical sidebar menu (the summary says VERTICAL SIDEBAR NAV): the sections go in a sidebar styled like it, and the header keeps the site's labels. `navMode: "site"` brings back the old side table of contents with the site's labels in the header.
   - `nav`: the site's real menu labels (shown in the "original menu" example header and the footer) (pre-filled; trim to at most 7). If the summary says HAMBURGER ONLY or MENU is empty or wrong, fill it from what `header.png` shows (or the site's main sections). If no item has `children`, give one item 2–3 plausible children so the dropdown gets demoed.
   - `logo`: if LOGO is `none` or clearly wrong (an icon, not the logo), download the right one into the folder and set the file name.
   - `fonts`: site fonts if marked ✓google, otherwise the suggested substitute; update `fonts.note`.
   - `sources`: one short "how obtained" line per brand colour (computed / stylesheet / sampled / derived).
   Schema and every optional field: `references/tokens.md`. Read it only if you need a field not shown in the draft.
4. **Build + validate** (one call):
   `node $S/build.mjs design-systems/<slug> && node $S/validate.mjs design-systems/<slug>`
   Fix every FAIL line. Treat CONTRAST WARNINGS as real: darken the colour or change its `-fg`.
5. **Compare** `_check-desktop.png` with `header.png`. If the header or palette doesn't match, adjust tokens and rebuild. For looks the tokens can't express, write `design-systems/<slug>/theme.css` (it's appended after the base CSS) and rebuild. Keep it short.

Done = validate has no FAILs and the header looks like the site's. Report the path, the main colours and fonts, and any substitutions.

## Without a reference website

Copy `assets/tokens.example.json` to `design-systems/<slug>/tokens.json`, then choose a cohesive palette (primary, a dark secondary, a distinct accent, two extras), Google fonts and shape values. Set `source` to null and `sources` to {}. Then run steps 4 and 5. Be creative with the palette, and still check contrast.

## Rules

- Colours and fonts must come from the site's real rendered styles (the extractor), never from memory or from another generated design file in the workspace.
- The output is one self-contained `index.html`. The only external resources allowed are Google Fonts and the sample video. The logo is embedded.
- Change the look through tokens first, `theme.css` second. Edit `assets/*` only to fix a bug or add a component for every design system. Those files are shared.
- Requirements checklist (what the template already covers): `references/spec.md`. Use it when the user asks for changes or new components.

## Fallback when no Chrome or Edge is installed

Use the chrome-devtools MCP: `navigate_page` to the url, then `evaluate_script` with the contents of `scripts/lib/page-extract.js` as the function. Hover a menu item with `hover` and take one screenshot. Build `tokens.json` by hand from the JSON, following `assets/tokens.example.json`, save the logo yourself, then continue at step 4.
