# Requirements and where they are implemented

| Requirement | Implementation |
|---|---|
| Svelte 5 + Vite, TypeScript everywhere | `template/` (strict `tsconfig.json`, `<script lang="ts">`, `.ts`/`.svelte.ts` modules); `npm run build` runs `svelte-check` first |
| Shared state in stores, one file per slice | `src/lib/stores/`: `language.svelte.ts`, `ui.svelte.ts` (overlay + toasts), `forms.svelte.ts` (drafts + saved), `table.svelte.ts` (data, sort, filter, paging). Rune classes (`$state`, `$derived`), no extra library |
| Reusable components with a subfolder per family, each with component, styles and tests | `src/lib/components/<Family>/{Component}.svelte`, `<Family>.css` (generated from the design system), `<Family>.test.ts` |
| Components have props for everything the design system varies | e.g. `Button` (variant, appearance, size, icon, iconRight, iconOnly, loading, block, tooltip), `Panel` (variant, surface, title, icon, footer), `Tabs` (variant, color, disabled items). Composition with snippets (`children`, `footer`, `actions`, `filters`, `Column.cell`) |
| A routed page per component family, persistent top menu | `src/navigation.ts` + `src/routes.ts`; `lib/router/router.svelte.ts` (history router, base-URL aware) + `lib/router/Link.svelte` (sets `aria-current` like NavLink); `components/Header/TopMenu.svelte` groups as dropdowns, marks the active page and group |
| Every section of the design system | Colours, Typography, Grid, Buttons, Tabs, Forms, Tables, Modals, Spinner & overlay, Panels & alerts & jumbotrons & toasts, Images & video, Dashboard, Header & footer |
| One config file for colours, fonts etc. | `src/design.config.json`, applied at runtime by `lib/theme/applyTheme.ts` (same colour algorithm as the design-system build) |
| Keep the design system's look, including how rounded things are | The design system's own CSS is split into the component CSS files; radius values come from its `--radius*`, `--btn-radius`, `--input-radius`, `--panel-radius` variables |
| Page logic in separate TypeScript files | `src/pages/<Page>/<page>.ts` or `<page>.svelte.ts` (`create<Page>Page()`), the `.svelte` file only renders |
| Table: sort/filter/paginate in the store | `stores/table.svelte.ts`: `filterSort()` + memoized `$derived` `visible` and `view`; rows in `$state.raw` (no deep proxy for 10,000 rows); `DataTable.svelte` is presentational |
| Rows-per-page dropdown (10, 50, 100) from config | `design.config.json` → `table.pageSizes` |
| Search box, sort per column, pagination in the store | `setSearch`, `toggleSort`, `setPage`, `setPageSize`; pagination collapses long ranges (1 … 4 5 6 … 1000) |
| Locale-aware sorting (ÆØÅ) and number/date formatting | `Intl.Collator(locale)`: nb/nn put Æ Ø Å after Z, en sorts Å with A; `Intl.NumberFormat` / `DateTimeFormat` per language |
| Demo data that shows all of this; 10,000+ rows without performance issues | `stores/demoData.ts` (names/cities with Æ Ø Å, Aa, decimals, dates); 10,000 rows, only the current page renders; tested < 500 ms to sort |
| i18n, all text in JSON, per page, switcher in the top menu, stored in a store, nb default, nn + en, no reload | `lib/i18n/i18n.svelte.ts` (i18next core; `t` and `pageText(ns, bundles)` read `language.current`, so every `{t(...)}` re-renders on change), `pages/<Page>/{nb,nn,en}.json`, `components/Header/LanguageSwitcher.svelte` |
| Dismissible alerts | `Alert dismissible` |
| Spinner while fetching; toast on success/failure, in the current language | `table.fetchRows()` → table spinner; `createTablePage().load()` toasts `table.loaded` / `table.failed`; `components/Panels/Toaster.svelte` uses the design system's own `.toast` CSS |
| Forms in a modal or on a page, validation with translated messages, save disabled until valid, cancel, reset, save to the store with a toast | `lib/forms/createForm.svelte.ts` + `pages/Forms` (page) + `pages/Modals` (modal form) |
| Dual list selector (accumulator): two filterable lists, add/remove selected or all, optional ordering, locked and disabled items, keyboard, drag and drop, validation, translated | `components/Forms/DualList.svelte` (`bind:value` or `value` + `onChange` = chosen values in order; `labels`, `ordered`, `locked`/`disabled` options). Styled by the design system's own `.dual-list` CSS in `Forms.css`. Texts in `common:dualList.*`. Demo + required field in `pages/Forms` |
| Form drafts kept per form while typing; still there after leaving and returning | `forms` store `drafts[formId]`; cancel = back to last saved, reset = back to initial |
| Rounded boxes never get a line on only some sides | Panels and forms use the design system's full borders (or none); no one-sided borders on rounded form containers |
| Accessibility | Native `<dialog>`, ARIA tabs, listboxes and menus, labelled icon buttons, `aria-invalid`/`aria-describedby` on fields, `inert` page under the overlay; svelte-check a11y warnings are clean |
