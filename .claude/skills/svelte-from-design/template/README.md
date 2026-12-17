# {{NAME}} design system (Svelte)

Generated from `{{SOURCE}}` by the svelte-from-design skill.

- `npm run dev` – start
- `npm test` – unit tests (Vitest)
- `npm run build` – type-check (svelte-check) and build

Change colours, fonts, corner radius, table page sizes and languages in **src/design.config.json**.
Texts: `src/lib/i18n/locales/*.json` (shared) and `src/pages/<Page>/{nb,nn,en}.json` (per page).

## Developer guide

### Where things live

| What | Where |
|---|---|
| Menu (groups, order, paths) | `src/navigation.ts` – `NAV` (and `ALL_PAGES`, the flat list of pages) |
| Routes (path → page component) | `src/routes.ts` – `PAGES` map; `ROUTES` is generated from `NAV`, unknown paths show the home page |
| Router | `src/lib/router/router.svelte.ts` (`router.path`, `navigate()`), `src/lib/router/Link.svelte` (`<Link to="/x">`) |
| App shell (header, footer, toasts, overlay) | `src/App.svelte` |
| Pages | `src/pages/<Name>/` – `<Name>Page.svelte` (view), `<name>.ts` or `<name>.svelte.ts` with `create<Name>Page()` (logic), `nb/nn/en.json` (texts) |
| Page wrapper (container + `<h1>`) | `src/pages/PageShell.svelte` |
| Reusable components | `src/lib/components/<Family>/` – `.svelte` files, `<Family>.css`, `<Family>.test.ts` |
| Global state (Svelte 5 rune classes, no library) | `src/lib/stores/<feature>.svelte.ts` – a class with `$state`/`$derived` fields and an exported singleton |
| Toasts and page overlay | `src/lib/stores/ui.svelte.ts` – `toast.success(...)`, `ui.showOverlay(...)` |
| Form state + validation | `src/lib/forms/createForm.svelte.ts` (drafts are kept in the `forms` store, `src/lib/stores/forms.svelte.ts`) |
| Shared texts (menu, buttons, validation) | `src/lib/i18n/locales/{nb,nn,en}.json` (namespace `common`), translator `t` in `src/lib/i18n/i18n.svelte.ts` |
| Brand (colours, fonts, radius, languages, table sizes) | `src/design.config.json` → `src/lib/theme/config.ts` |

How a request flows: **URL** → `router.path` → `pageFor()` in `routes.ts` → `<Name>Page.svelte` → `create<Name>Page()` → reads and updates stores in `src/lib/stores`, gets texts with `pageText` → renders components from `src/lib/components`.

Rule of thumb: the `.svelte` page only renders. All logic (state, loading, event handlers, texts) lives in `create<Name>Page()`, so you can test the logic without the markup.

Runes (`$state`, `$derived`, `$effect`) only work in `.svelte` and `.svelte.ts` files. If a logic file or store uses them, its name must end in `.svelte.ts`. Import it without the `.ts`: `'./invoices.svelte'`.

### Add a new page

Example: an **Invoices** page at `/invoices`, shown in the *Content* menu group. Use the key `invoices` everywhere. The menu, routing and home page all look it up by that key.

**1. Create the page folder** `src/pages/Invoices/`

`nb.json`, `nn.json`, `en.json` must have the same keys. Here is `en.json`:
```json
{ "title": "Invoices", "intro": "All invoices for the current year.", "reload": "Reload", "failed": "Could not load invoices: {{error}}" }
```

`invoices.ts` holds the logic. It uses no runes itself, so a plain `.ts` file is enough:
```ts
import { pageText } from '../../lib/i18n/i18n.svelte';
import { invoices } from '../../lib/stores/invoices.svelte';
import { toast } from '../../lib/stores/ui.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createInvoicesPage() {
  const t = pageText('invoices', { nb, nn, en });   // namespace = page key
  const reload = async () => {
    if (!(await invoices.load())) toast.error(t('failed', { error: invoices.error }));
  };
  if (invoices.status === 'idle') void reload();
  return { t, invoices, reload };
}
```

`InvoicesPage.svelte` only renders:
```svelte
<script lang="ts">
  import Button from '../../lib/components/Buttons/Button.svelte';
  import Spinner from '../../lib/components/Spinner/Spinner.svelte';
  import PageShell from '../PageShell.svelte';
  import { createInvoicesPage } from './invoices';

  const { t, invoices, reload } = createInvoicesPage();
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <Button onclick={() => void reload()} loading={invoices.status === 'loading'}>{t('reload')}</Button>
  {#if invoices.status === 'loading'}
    <Spinner label={t('common:loading')} />
  {:else}
    <ul>{#each invoices.items as i (i.id)}<li>{i.customer}</li>{/each}</ul>
  {/if}
</PageShell>
```
`PageShell` gives you the standard container and the `<h1>`. Every page needs an `<h1>`. Texts update by themselves when the language changes, because `t` reads the language store.

**2. Menu label.** Add `"invoices": "Invoices"` under `menu` in **all three** `src/lib/i18n/locales/{nb,nn,en}.json`.

**3. Home page card.** Add `"invoices": "…"` under `desc` in `src/pages/Home/{nb,nn,en}.json`. The home page shows a card for every page in `ALL_PAGES`.

**4. Menu entry** in `src/navigation.ts`:
```ts
{ key: 'content', children: [/* … */, { key: 'invoices', path: '/invoices' }] },
// or as a top-level item without a dropdown:
{ key: 'invoices', path: '/invoices' },
```
For a new dropdown group, add `{ key: 'finance', children: [...] }` and a `menu.finance` label.

**5. Route** in `src/routes.ts`: import the page and add it to `PAGES` under the same key:
```ts
import InvoicesPage from './pages/Invoices/InvoicesPage.svelte';
export const PAGES: Record<string, Component> = { /* … */, invoices: InvoicesPage };
```
`ROUTES` is generated from `NAV`, so you don't add the path anywhere else.

**6. State: pick the smallest scope that works**

| The state is… | Use |
|---|---|
| only needed while the page is open (open/closed, a toggle) | `let open = $state(false)` inside `createInvoicesPage()` (rename the file to `invoices.svelte.ts`), returned as a getter: `get open() { return open; }`. See `pages/Spinner/spinner.svelte.ts` |
| a form the user fills in | `createForm(formId, INITIAL, validate)` from `src/lib/forms/createForm.svelte.ts`, called inside `create<Name>Page()`. Drafts survive navigation; see `pages/Forms/forms.svelte.ts` |
| data from an API, or state shared across pages / kept when you navigate away | a store in `src/lib/stores` (below) |

Return reactive values as getters (`get busy() { return busy; }`), not as plain values. A plain value is copied once and never updates.

New store in `src/lib/stores/invoices.svelte.ts`:
```ts
export interface Invoice { id: string; customer: string; amount: number }

export class InvoicesStore {
  items = $state<Invoice[]>([]);
  status = $state<'idle' | 'loading' | 'succeeded' | 'failed'>('idle');
  error = $state<string | null>(null);

  /** Fetches the invoices; returns false (and sets `error`) when it fails. */
  async load(): Promise<boolean> {
    this.status = 'loading'; this.error = null;
    try {
      const res = await fetch('/api/invoices');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.items = (await res.json()) as Invoice[];
      this.status = 'succeeded';
      return true;
    } catch (e) {
      this.status = 'failed'; this.error = e instanceof Error ? e.message : 'Error';
      return false;
    }
  }
}

export const invoices = new InvoicesStore();
```
There is no central store to register it in. Every module that imports `invoices` shares the same instance, and the data stays when you navigate away. Export the class too, so tests can create a fresh one. Put filtering and sorting in `$derived` / `$derived.by` fields in the store, as `TableStore` in `src/lib/stores/table.svelte.ts` does. For language-aware sorting, read `language.locale` (from `language.svelte.ts`) inside the `$derived` and use `Intl.Collator`. For large lists (thousands of rows), use `$state.raw` and replace the array as a whole, as is done for `table.rows`.

Show results with `toast.success(...)` / `toast.error(...)` from `src/lib/stores/ui.svelte.ts`. To block the whole page during a long operation, use `ui.showOverlay(text)` / `ui.hideOverlay()` from the same file.

**7. New components (optional).** Put them in `src/lib/components/<Name>/` with their own `.css` (imported from the `.svelte` file) and `.test.ts`. Use Svelte 5 runes only: `$props()`, snippets (`{@render children?.()}`), `onclick`; not `export let`, `$:`, `<slot>` or `on:`. Use only the design system CSS variables (`var(--primary)`, `var(--radius-lg)`, …), never hard-coded colours. Don't edit the component CSS files that came from the design system, because the next scaffold overwrites them. Put new styles in your own files or in `src/styles/app.css`.

**8. Tests.** Test the store the way `src/lib/stores/table.test.ts` does: create a fresh `new InvoicesStore()` and stub the API with `vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify([...]))))` (undo it with `vi.unstubAllGlobals()` in `afterEach`). Test the page with `render(InvoicesPage)` from `@testing-library/svelte`. No providers are needed, because stores and the router are plain modules. The default test language is `nb`. If a test switches language, reset it with `afterEach(() => language.set('nb'))`. For components that take `children`, use the `text()` helper in `src/test/snippet.ts`.

**9. Check:** run `npm test` and `npm run build`. The build runs `svelte-check` first and fails on type errors and on unused imports, variables or parameters, in both `.ts` and `.svelte` files (`noUnusedLocals`, `noUnusedParameters`).

**Checklist:** page folder (view + `create<Name>Page` + 3 language files) · `menu.<key>` ×3 · Home `desc.<key>` ×3 · `NAV` · `PAGES` · store in `src/lib/stores` (if needed) · tests.

### Hide or remove a page

`ROUTES` is generated from `NAV`, so what you change depends on how hidden the page should be:

| Goal | Do this |
|---|---|
| **Remove from menu and URL** (keep the code) | Delete or comment out the entry in `NAV` (`src/navigation.ts`). The menu item, home card and route all disappear. The URL then shows the home page. The `PAGES` entry can stay. |
| **Hide from menu but keep the URL working** (e.g. a link from an email or a page under construction) | Remove the entry from `NAV`, then add the path by hand in `src/routes.ts`: `export const ROUTES: Record<string, Component> = { '/': HomePage, '/invoices': InvoicesPage, ...Object.fromEntries(...) }`. No menu item will be highlighted on that page. |
| **Hide a whole dropdown group** | Delete the group object (`{ key: 'content', children: [...] }`) from `NAV`. |
| **Delete permanently** | Do the first row, then delete `src/pages/<Name>/`, its import and `PAGES` entry in `routes.ts`, `menu.<key>` in the 3 common locale files, `desc.<key>` in the 3 Home files, and the store in `src/lib/stores` if no other page uses it. Then run `npm test && npm run build`. |
| **Hide one page per environment / feature flag** | Filter `NAV` where it is declared. For a top-level item: `export const NAV: NavEntry[] = [ … ].filter((e) => e.key !== 'invoices' \|\| import.meta.env.VITE_SHOW_INVOICES === 'true');`, and set `VITE_SHOW_INVOICES=true` in `.env.local`. |

The Home page links to `/colors` and `/buttons` from its hero buttons (`navigate(...)` in `src/pages/Home/HomePage.svelte`). If you hide those pages, update that file too. The tests in `src/lib/components/Header/TopMenu.test.ts` and `src/lib/i18n/i18n.test.ts` use the `forms` page and the *Components* group, so update them if you remove those.
