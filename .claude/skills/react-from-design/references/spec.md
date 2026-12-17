# Requirements and where they are implemented

| Requirement | Implementation |
|---|---|
| React + Vite, TypeScript everywhere | `template/` (strict `tsconfig.json`, `.ts`/`.tsx` only) |
| Redux | `src/reduxstore/` with one subfolder per slice: `language/`, `ui/` (overlay), `forms/` (drafts + saved), `table/` (data, sort, filter, paging), `board/` (cards, grouping, collapsed lanes, filter) |
| Reusable components with a subfolder per family, each with component, styles and tests | `src/components/<Family>/{Component}.tsx`, `<Family>.css` (generated from the design system), `*.test.tsx` |
| Components have props for everything the design system varies | e.g. `Button` (variant, appearance, size, icon, iconRight, iconOnly, loading, block, tooltip), `Panel` (variant, surface, title, icon, footer), `Tabs` (variant, color, disabled items) |
| A routed page per component family, persistent top menu with React Router | `src/navigation.ts` + `src/routes.tsx`; `components/Header/TopMenu.tsx` uses `NavLink`, groups as dropdowns, marks the active page and group |
| Every section of the design system | Colours, Typography, Grid, Buttons, Tabs, Forms, Tables, Board, Modals, Spinner & overlay, Panels & alerts & jumbotrons & toasts, Images & video, Dashboard, Header & footer |
| One config file for colours, fonts etc. | `src/design.config.json`, applied at runtime by `theme/applyTheme.ts` (same colour algorithm as the design-system build) |
| Keep the design system's look, including how rounded things are | The design system's own CSS is split into the component CSS files; radius values come from its `--radius*`, `--btn-radius`, `--input-radius`, `--panel-radius` variables |
| Page hooks with TypeScript in separate files | `src/pages/<Page>/use<Page>Page.ts(x)` |
| Table: Redux Toolkit, sort/filter/paginate in the store | `reduxstore/table/tableSlice.ts`: memoized selectors (`selectVisibleRows`, `selectTablePage`) do filter + sort; the component (`DataTable`) is presentational |
| Rows-per-page dropdown (10, 50, 100) from config | `design.config.json` → `table.pageSizes` |
| Search box, sort per column, pagination in the store | `setSearch`, `toggleSort`, `setPage`, `setPageSize`; pagination collapses long ranges (1 … 4 5 6 … 1000) |
| Locale-aware sorting (ÆØÅ) and number/date formatting | `Intl.Collator(locale)`: nb/nn put Æ Ø Å after Z, en sorts Å with A; `Intl.NumberFormat` / `DateTimeFormat` per language |
| Demo data that shows all of this; 10,000+ rows without performance issues | `table/demoData.ts` (names/cities with Æ Ø Å, Aa, decimals, dates); 10,000 rows, only the current page renders; tested < 500 ms to sort |
| i18n with react-i18next, all text in JSON, hook per page, switcher in the top menu, stored in Redux, nb default, nn + en, no reload | `i18n/i18n.ts`, `i18n/usePageText.ts`, `pages/<Page>/{nb,nn,en}.json`, `components/Header/LanguageSwitcher.tsx`, `language` slice synced in `App.tsx` |
| Dismissible alerts | `Alert dismissible` |
| Spinner while fetching; toast (react-toastify) on success/failure, in the current language | `fetchRows` thunk → table spinner; `useTablePage.load()` toasts `table.loaded` / `table.failed` |
| Forms in a modal or on a page, validation with translated messages, save disabled until valid, cancel, reset, save to Redux with a toast | `hooks/useForm.ts` + `pages/Forms` (page) + `pages/Modals` (modal form) |
| Dual list selector (accumulator): two filterable lists, add/remove selected or all, optional ordering, locked and disabled items, keyboard, drag and drop, validation, translated | `components/Forms/DualList.tsx` (controlled: `value` = chosen values in order; `labels`, `ordered`, `locked`/`disabled` options). Styled by the design system's own `.dual-list` CSS in `Forms.css`. Texts in `common:dualList.*`. Demo + required field in `pages/Forms` |
| Board with swimlanes: status columns with WIP limits, lanes grouped by assignee, epic or priority (collapsible), filter, drag and drop between columns and lanes, keyboard moves (Space, arrows, Esc) with screen-reader announcements, details dialog with move buttons for touch, translated | `components/Board/Board.tsx` (controlled, presentational) + `boardModel.ts` (types, lane order with `Intl.Collator`, `applyMove`). State in `reduxstore/board/boardSlice.ts` so moves survive navigation. Styled by the design system's Board CSS in `Board.css`. Texts in `common:board.*`; card titles and epics in `pages/Board/*.json` |
| Form drafts kept per form while typing; still there after leaving and returning | `forms` slice `drafts[formId]`; cancel = back to last saved, reset = back to initial |
| Rounded boxes never get a line on only some sides | Panels and forms use the design system's full borders (or none); no one-sided borders on rounded form containers |
| Accessibility | Native `<dialog>`, ARIA tabs and menus, labelled icon buttons, `aria-invalid`/`aria-describedby` on fields, `inert` page under the overlay |
