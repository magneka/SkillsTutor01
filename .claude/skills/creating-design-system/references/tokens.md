# tokens.json reference

Only base values go here. `build.mjs` derives the rest:
- 50–900 scales for every colour
- readable `-fg` text colours
- contrast-safe link and focus colours
- the Bootstrap grid
- the Google Fonts URL (weights come from `extract.json` when present)

Missing fields fall back to sensible defaults.

| Field | Meaning |
|---|---|
| `name`, `slug`, `tagline` | Brand name (shown in the hero and footer), folder name, one-line description |
| `source`, `extractedAt` | Reference URL and date, or `null` for an original design |
| `logo`, `logoFooter` | File names in the output folder (svg/png/webp/jpg). `null` gives a text wordmark. Without `logoFooter`, a dark footer shows the header logo turned white; set `keepFooterLogoColors: true` to stop that |
| `colors.primary` | Main brand / action colour (buttons, links, active states) |
| `colors.secondary` | Dark structural colour (dark panels, code, footer default) |
| `colors.accent` | Distinct highlight colour |
| `colors.extra1`, `extra2` | Companion colours (charts, gradient, panels) |
| `colors.bg`, `surface`, `text`, `muted`, `border` | Page background, card background, body text, secondary text, lines |
| `colors.hero`, `heroHeading`, `heading` | Hero background tint, hero h1 colour, colour of all headings (optional) |
| `colors.success`, `warning`, `danger`, `info` | Semantic colours. Harmonise with the brand if the site has its own |
| `fonts.body`, `heading`, `nav`, `accent`, `mono` | Google Fonts family names. `accent` is optional (quotes, figures) |
| `fonts.bodyWeight`, `headingWeight`, `headingTransform`, `headingTracking` | Typography details from the site |
| `fonts.note` | Shown on the Fonts section: where the fonts came from and any substitutions |
| `header.bg`, `fg`, `height`, `logoHeight`, `border` | Header bar |
| `header.fontSize`, `fontWeight`, `transform`, `tracking`, `linkPadding`, `linkRadius`, `gap` | Menu link typography and spacing |
| `header.indicator` | `bar` (line under the link, drawn as a pseudo-element), `underline` (text-decoration), `pill` / `box` (background), `none` |
| `header.indicatorColor`, `indicatorHeight`, `indicatorInset` | Bar colour, thickness, horizontal inset |
| `header.hoverBg`, `hoverFg`, `hoverWeight` | Menu hover state |
| `header.activeFg`, `activeWeight` | Current page item |
| `header.dropdownBg`, `dropdownFg`, `dropdownHoverBg`, `dropdownRadius`, `dropdownShadow`, `dropdownBorder` | Submenu |
| `header.searchBtnBg` | Search button colour (defaults to primary) |
| `layout` | `top` (default): the page's sections are the header menu, grouped as dropdowns, with the site's menu styling. `left`: sections in a sidebar styled like the site's menu (for sites with vertical navigation); the header keeps the site's labels |
| `navMode` | `sections` (default) or `site` (the site's labels in the header plus a plain table of contents on the left, the old behaviour) |
| `nav` | `[{ "label": "Services", "children": ["A", "B"] }, { "label": "Contact" }]`. The first item is shown as active |
| `footer.bg`, `fg`, `link` | Footer colours |
| `shape.radius`, `radiusLg` | Card / panel radius |
| `shape.btnRadius`, `btnWeight`, `btnTransform`, `btnTracking`, `btnPadding`, `btnBorderWidth` | Buttons |
| `shape.inputRadius`, `borderWidth` | Form controls, panel border width |
| `containerMax` | Max page width, e.g. `"1320px"` |
| `surfaces` | `[{ "kind": "band" or "card", "bg", "gradient", "fg", "heading", "border", "radius", "label" }]`: section and card backgrounds from the site. Each becomes `.surface-N` (works on any element, `.panel` or `.jumbotron`) and is demoed under Colours, Panels and Jumbotrons |
| `panel` | `{ "bg", "border", "borderWidth", "radius" }`: default panel look, taken from the site's most common card |
| `sources` | `{ "primary": "computed: primary button bg (5 buttons)" }`. Rendered as the "Where the colours come from" table and as a CSS comment |
| `vars` | Raw CSS variable overrides, applied last: `{ "--table-head-bg": "#F0F0F0" }` |

Variables available to `theme.css` include `--primary-50..900`, `--primary-fg`, the same for every colour, `--surface-2`, `--link`, `--font-*`, `--radius*`, `--btn-*`, `--header-*`, `--nav-*`, `--dd-*`, `--footer-*` and `--space-1..8` (4, 8, 12, 16, 24, 32, 48, 64 px).
