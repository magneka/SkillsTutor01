# Requirements checklist

These are the original requirements, and where the template meets each one. Use this list when the user asks for changes. Add new components to `assets/` so every design system gets them.

| Requirement | Where |
|---|---|
| One self-contained HTML file, CSS in `<style>`, JS in `<script>` | `build.mjs` inlines `base.css`, the generated grid, `theme.css` and `components.js` |
| Look and feel from the reference site: colours, fonts, menu, logo | `extract.mjs` → `tokens.json`, reviewed by Claude |
| Colours: primary, secondary, accent and extras, consistent use, spacing scale, radius scale | `#colors`: swatches, 50–900 scales, source table, spacing and radius demos |
| Fonts: primary and secondary stacks, all weights and italics, headings and running text, a code font | `#fonts`: one specimen card per family, headings, text, blockquote, `pre` |
| Grid: Bootstrap 12 columns, xs/sm/md/lg/xl/xxl, mobile-first, `.col`, `.col-auto`, `.offset-*`, `.g-*`/`.gx-*`/`.gy-*`, percentage widths | Generated in `build.mjs`. `.col-*` and `.col-xs-*` both work. Demo in `#grid` |
| Panels: several colours and borders, no shadows, grid inside panels, alerts, notifications, jumbotrons (one full width) | `#panels` (the hero is `.jumbotron-full`) |
| Tabs: disabled option, bordered tabs in several colours, border around the content | `#tabs`: underline, bordered, bordered primary, filled, pills |
| Forms: every control type; label above, help below; invalid = red border and error message instead of help; disabled greys out label, help and control; required asterisk; form alert and disabled submit while invalid; slight grow on hover; larger on touch devices | `#forms` plus `DS.validate`, `@media (pointer:coarse)` |
| Dual list selector (accumulator): two lists with filters, add/remove selected or all, optional ordering, locked items, keyboard, drag and drop, validation | `#forms` (`<select multiple data-dual-list>`, `DS.dualList`) |
| Buttons: styles, sizes, states, icons, text, both; hover message | `#buttons`. Tooltips via `data-tip` |
| Tables: styles, sizes, states, header row, responsive, filter and sort in the header, pagination in the footer | `#tables` plus `DS.dataTable`, stacked cards under 768px |
| Board with swimlanes: status columns with WIP limits, lanes grouped by assignee, epic or priority (collapsible), cards with type, key, epic, labels, points, priority and avatar, filter, drag and drop between columns and lanes, keyboard moves with announcements, details dialog with move buttons for touch | `#board` plus `DS.board`, horizontal scroll with snap on small screens |
| Header: logo, menu with dropdowns, search, hamburger on mobile, sticky, visually distinct, the site's icons and logo | `.site-header`, menu labels and states from the site |
| Footer with copyright | `.site-footer` |
| Modals: OK/Cancel, confirm, alert, form with validation | `#modals` (`<dialog>`, `DS.modal`) |
| Spinner with an overlay that disables the page | `#spinner` (`DS.loading`, `inert`) |
| Image and video panels: caption, lightbox, hover zoom, right-click menu, responsive grid layouts | `#media` |
| Dashboard: panels, charts, tables | `#dashboard` |
| WCAG 2: aria attributes, contrast, focus states, keyboard support | Throughout. `build.mjs` warns about low contrast |

JS API on `window.DS`: `toast(msg, type)`, `modal({...})`, `loading(ms, text)`, `validate(form)`, `dataTable(el, cols, rows)`, `dualList(select)`, `board(el, { columns, cards, groupBy })` (returns `{ cards }` with the current state).
