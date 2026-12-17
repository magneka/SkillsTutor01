# {{NAME}} design system (React)

Generated from `{{SOURCE}}` by the react-from-design skill.

- `npm run dev` – start
- `npm test` – unit tests (Vitest)
- `npm run build` – type-check and build

Change colours, fonts, corner radius, table page sizes and languages in **src/design.config.json**.
Texts: `src/i18n/locales/*.json` (shared) and `src/pages/<Page>/{nb,nn,en}.json` (per page).

## Developer guide

### Where things live

| What | Where |
|---|---|
| Menu (groups, order, paths) | `src/navigation.ts` – `NAV` |
| Routes (path → page component) | `src/routes.tsx` – `PAGES` map; routes are generated from `NAV` |
| App shell (header, footer, toasts, overlay) | `src/App.tsx` |
| Pages | `src/pages/<Name>/` – `<Name>Page.tsx` (view), `use<Name>Page.ts` (logic), `nb/nn/en.json` (texts) |
| Reusable components | `src/components/<Name>/` – `.tsx`, `.css`, `.test.tsx` |
| Global state (Redux Toolkit) | `src/reduxstore/<feature>/<feature>Slice.ts`, registered in `src/reduxstore/store.ts` |
| Typed hooks for the store | `src/reduxstore/hooks.ts` – `useAppSelector`, `useAppDispatch` |
| Form state + validation | `src/hooks/useForm.ts` (drafts are kept in the `forms` slice) |
| Shared texts (menu, buttons, validation) | `src/i18n/locales/{nb,nn,en}.json` (namespace `common`) |
| Brand (colours, fonts, radius, languages, table sizes) | `src/design.config.json` → `src/theme/config.ts` |

How a request flows: **URL** → `routes.tsx` → `<Name>Page.tsx` → `use<Name>Page()` → reads the store with `useAppSelector`/updates it with `useAppDispatch`, gets texts with `usePageText` → renders components from `src/components`.

Rule of thumb: the page component only renders. All logic (state, effects, event handlers, texts) lives in the `use<Name>Page` hook, so you can test the logic without the markup.

### Add a new page

Example: an **Invoices** page at `/invoices`, shown in the *Content* menu group. Use the key `invoices` everywhere. The menu, routing and home page all look it up by that key.

**1. Create the page folder** `src/pages/Invoices/`

`nb.json`, `nn.json`, `en.json` must have the same keys. Here is `en.json`:
```json
{ "title": "Invoices", "intro": "All invoices for the current year.", "reload": "Reload" }
```

`useInvoicesPage.ts` holds the logic:
```ts
import { useEffect } from 'react';
import { usePageText } from '../../i18n/usePageText';
import { useAppDispatch, useAppSelector } from '../../reduxstore/hooks';
import { fetchInvoices } from '../../reduxstore/invoices/invoicesSlice';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useInvoicesPage() {
  const { t } = usePageText('invoices', { nb, nn, en });   // namespace = page key
  const dispatch = useAppDispatch();
  const { items, status } = useAppSelector((s) => s.invoices);
  useEffect(() => { if (status === 'idle') void dispatch(fetchInvoices()); }, [status, dispatch]);
  return { t, items, loading: status === 'loading', reload: () => dispatch(fetchInvoices()) };
}
```

`InvoicesPage.tsx` only renders:
```tsx
import { PageShell } from '../Section';
import { Button } from '../../components/Buttons/Button';
import { Spinner } from '../../components/Spinner/Spinner';
import { useInvoicesPage } from './useInvoicesPage';

export default function InvoicesPage() {
  const { t, items, loading, reload } = useInvoicesPage();
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <Button onClick={reload}>{t('reload')}</Button>
      {loading ? <Spinner label={t('common:loading')} /> : <ul>{items.map((i) => <li key={i.id}>{i.customer}</li>)}</ul>}
    </PageShell>
  );
}
```
`PageShell` gives you the standard container and the `<h1>`. Every page needs an `<h1>`.

**2. Menu label.** Add `"invoices": "Invoices"` under `menu` in **all three** `src/i18n/locales/{nb,nn,en}.json`.

**3. Home page card.** Add `"invoices": "…"` under `desc` in `src/pages/Home/{nb,nn,en}.json`. The home page shows a card for every page in the menu.

**4. Menu entry** in `src/navigation.ts`:
```ts
{ key: 'content', children: [/* … */, { key: 'invoices', path: '/invoices' }] },
// or as a top-level item without a dropdown:
{ key: 'invoices', path: '/invoices' },
```
For a new dropdown group, add `{ key: 'finance', children: [...] }` and a `menu.finance` label.

**5. Route** in `src/routes.tsx`: import the page and add it to `PAGES` under the same key:
```ts
import InvoicesPage from './pages/Invoices/InvoicesPage';
export const PAGES = { /* … */, invoices: InvoicesPage };
```
The route itself is generated from `NAV`, so you don't add it to the `routes` array.

**6. State: pick the smallest scope that works**

| The state is… | Use |
|---|---|
| only needed while the page is open (open/closed, a toggle) | `useState` in `useInvoicesPage` |
| a form the user fills in | `useForm(formId, INITIAL, validate)` from `src/hooks/useForm.ts`. Drafts survive navigation; see `pages/Forms/useFormsPage.ts` |
| data from an API, or state shared across pages / kept when you navigate away | a Redux slice (below) |

New slice in `src/reduxstore/invoices/invoicesSlice.ts`:
```ts
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface Invoice { id: string; customer: string; amount: number }
interface InvoicesState { items: Invoice[]; status: 'idle' | 'loading' | 'succeeded' | 'failed'; error: string | null }
const initialState: InvoicesState = { items: [], status: 'idle', error: null };

export const fetchInvoices = createAsyncThunk('invoices/fetch', async () => {
  const res = await fetch('/api/invoices');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as Invoice[];
});

const invoicesSlice = createSlice({
  name: 'invoices',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchInvoices.pending, (s) => { s.status = 'loading'; s.error = null; })
      .addCase(fetchInvoices.fulfilled, (s, a) => { s.status = 'succeeded'; s.items = a.payload; })
      .addCase(fetchInvoices.rejected, (s, a) => { s.status = 'failed'; s.error = a.error.message ?? 'Error'; });
  },
});
export default invoicesSlice.reducer;
```
Register it in `src/reduxstore/store.ts`: `reducer: { …, invoices: invoicesReducer }`. `RootState` is inferred, so `useAppSelector((s) => s.invoices)` is typed automatically. Put filtering and sorting in memoized selectors (`createSelector`) in the slice file, as `reduxstore/table/tableSlice.ts` does. For language-aware sorting, pass `selectLocale` to the selector and use `Intl.Collator`. For large lists (thousands of rows), add the path to `ignoredPaths` in `store.ts`, as is done for `table.rows`.

Show results with `toast.success(...)`/`toast.error(...)` from `react-toastify`. To block the whole page during a long operation, use `dispatch(showOverlay(text))` / `hideOverlay()` from `uiSlice`.

**7. New components (optional).** Put them in `src/components/<Name>/` with their own `.css` and `.test.tsx`. Use only the design system CSS variables (`var(--primary)`, `var(--radius-lg)`, …), never hard-coded colours. Don't edit the component CSS files that came from the design system, because the next scaffold overwrites them. Put new styles in your own files or in `src/styles/app.css`.

**8. Tests.** Test the slice the way `reduxstore/table/tableSlice.test.ts` does. Test the page by rendering it inside `<Provider store={makeStore()}><MemoryRouter>…</MemoryRouter></Provider>`. The default test language is `nb`.

**9. Check:** run `npm test` and `npm run build`. The build fails on unused imports or variables (`noUnusedLocals`).

**Checklist:** page folder (view + hook + 3 language files) · `menu.<key>` ×3 · Home `desc.<key>` ×3 · `NAV` · `PAGES` · slice + `store.ts` (if needed) · tests.

### Hide or remove a page

Routes are generated from `NAV`, so what you change depends on how hidden the page should be:

| Goal | Do this |
|---|---|
| **Remove from menu and URL** (keep the code) | Delete or comment out the entry in `NAV` (`src/navigation.ts`). The menu item, home card and route all disappear. The URL then falls through to the `*` route and shows the home page. The `PAGES` entry can stay. |
| **Hide from menu but keep the URL working** (e.g. a link from an email or a page under construction) | Remove the entry from `NAV`, then add the route by hand in `src/routes.tsx`, before the `*` route: `{ path: 'invoices', element: <InvoicesPage /> }`. No menu item will be highlighted on that page. |
| **Hide a whole dropdown group** | Delete the group object (`{ key: 'content', children: [...] }`) from `NAV`. |
| **Delete permanently** | Do the first row, then delete `src/pages/<Name>/`, its import and `PAGES` entry in `routes.tsx`, `menu.<key>` in the 3 common locale files, `desc.<key>` in the 3 Home files, and the slice and its `store.ts` entry if no other page uses them. Then run `npm test && npm run build`. |
| **Hide one page per environment / feature flag** | Filter `NAV` before exporting. For a top-level item: `.filter((e) => e.key !== 'invoices' \|\| import.meta.env.VITE_SHOW_INVOICES === 'true')`, and set `VITE_SHOW_INVOICES=true` in `.env.local`. |

The Home page links to `/colors` and `/buttons` from its hero buttons. If you hide those pages, update `src/pages/Home/HomePage.tsx` too.

