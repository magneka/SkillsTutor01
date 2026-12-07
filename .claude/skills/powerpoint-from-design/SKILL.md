---
name: powerpoint-from-design
description: Create a PowerPoint template (.pptx, 16:9, with real slide layouts and placeholders) from a design system made by the creating-design-system skill (a design-systems/<slug>/ folder with tokens.json). Use when the user wants a PowerPoint/PPTX/slide template, slide master or presentation theme in the brand's colours, fonts and logo.
---

# PowerPoint from design

A script builds the template from `design-systems/<slug>/tokens.json` and the logo. **Do not hand-write slide XML or pptx code.** Change the look by editing `tokens.json` (or the design system) and rebuilding.

`S=.claude/skills/powerpoint-from-design/scripts`. Output: `design-systems/<slug>/<slug>-template.pptx` unless the user names another path.

## Steps
1. **Install once** (skip if `$S/node_modules` exists): `npm install --prefix $S`
2. **Build**: `node $S/build.mjs design-systems/<slug> [out.pptx] [--no-samples]`
   - Needs `tokens.json` (stop and suggest the creating-design-system skill if missing).
   - The logo is rendered to a transparent PNG with headless Chrome/Edge in a dark and a light variant (SVG fallback without Chrome).
3. **Check**: open the file (`open <file>` on macOS) and look at every sample slide. Fix only real differences, by changing tokens or `build.mjs` and rebuilding.
4. **Report**: path, fonts, colours used, and the font notice below.

## What you get
- **Layouts** (all with placeholders, so *New Slide* and *Reset* work): Title, Section, Title + Content, Two columns, Three cards (card colours from the design system's `surfaces`), Closing.
- **Theme**: heading/body fonts, and the colour picker palette (`accent1–6`, `dk2`, `lt2`, hyperlink) patched to the brand colours.
- **Sample slides**: one per layout plus a colour palette slide. Delete them or use `--no-samples`.
- Footer on content layouts: logo, company name, slide number.

## Token mapping
| Token | Used for |
|---|---|
| `colors.secondary` | Title slide background, logo colour on light slides |
| `colors.primary` | Titles, Closing background, accent 1 |
| `colors.hero` / `heroHeading` | Section slide background / heading |
| `colors.bg`, `text`, `muted`, `border` | Content slide background, body text, footer, lines |
| `colors.accent`, `extra1`, `extra2` | Accent bars and theme accents 2–4 |
| `fonts.heading/body` + weights | Theme fonts. Weight 300 → "<Font> Light", 600 → "<Font> SemiBold" |
| `surfaces[kind=card]` | The three cards |
| `logo` | Title, Closing (white) and footer (dark) |

## Rules and caveats
- **Fonts must be installed** on the machine that opens the file (PowerPoint does not embed them). Tell the user to install the family, including the Light/SemiBold weights for Google fonts such as Montserrat. Without them PowerPoint substitutes another font.
- Layout names are the uppercase keys (`TITLE_CONTENT` etc.). Rename in PowerPoint's Slide Master view if wanted.
- To add a layout, add a `pptx.defineSlideMaster` block in `build.mjs` using the `ph()`, `heading()`, `body()` and `footer()` helpers.
- Quick Look on macOS only shows slide 1; use PowerPoint, Keynote or Google Slides to review the rest.

## Making a presentation (not just a template)
Write an outline JSON and pass it with `--content=outline.json`; the sample slides are then replaced by your slides, built on the same layouts. Slide types: `title` (title, subtitle), `section` (title, body), `content` (title, bullets; a bullet may be `{text, level:1}`), `two` (title, left[], right[]), `cards` (title, cards[3]{title, body}), `code` (title, code, caption), `closing` (title, body). Any slide can have `notes` (speaker notes). Keep to ≤ 5 bullets and ≤ 12 words each. Example: `presentations/skills-in-claude.json`.
