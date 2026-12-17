# {{NAME}} design system (Vue)

Generated from `{{SOURCE}}` by the vue-from-design skill.

- `npm run dev` – start
- `npm test` – unit tests (Vitest)
- `npm run build` – type-check (vue-tsc) and build

Change colours, fonts, corner radius, table page sizes and languages in **src/design.config.json**.
Texts: `src/i18n/locales/*.json` (shared) and `src/pages/<Page>/{nb,nn,en}.json` (per page).

## Developer guide

### Where things live

| What | Where |
|---|---|
| Menu (groups, order, paths) | `src/navigation.ts` – `NAV` |
| Routes (path → page component) | `src/router.ts` – `PAGES` map; routes are generated from `NAV` (`ALL_PAGES`) |
| App shell (header, footer, toasts, overlay) | `src/App.vue` |
| Pages | `src/pages/<Name>/` – `<Name>Page.vue` (view), `use<Name>Page.ts` (logic, a composable), `nb/nn/en.json` (texts) |
| Page layout helpers | `src/pages/PageShell.vue` (container + `<h1>` + intro), `src/pages/Demo.vue` (showcase block) |
| Reusable components | `src/components/<Name>/` – `.vue`, `.css`, `.test.ts` |
| Global state (Pinia) | `src/stores/<feature>/<feature>.ts` – `use<Feature>Store` made with `defineStore` |
| Form state + validation | `src/composables/useForm.ts` (drafts are kept in the `forms` store) |
| Toasts and page overlay | `src/stores/ui/ui.ts` – `toast.success(...)`, `useUiStore().showOverlay(...)` |
| Shared texts (menu, buttons, validation) | `src/i18n/locales/{nb,nn,en}.json` (namespace `common`) |
| Page texts | `src/i18n/usePageText.ts` – registers a page's own `nb/nn/en.json` as its namespace |
| Brand (colours, fonts, radius, languages, table sizes) | `src/design.config.json` → `src/theme/config.ts` |
| Test helpers | `src/test/setup.ts` (fresh Pinia per test), `src/test/render.ts` – `renderApp` |

How a request flows: **URL** → `router.ts` → `<Name>Page.vue` → `use<Name>Page()` → reads and updates a Pinia store (`use<Feature>Store()`), gets texts with `usePageText` → renders components from `src/components`.

Rule of thumb: the page component only renders. All logic (state, `onMounted` loading, event handlers, texts) lives in the `use<Name>Page` composable, so you can test the logic without the markup. Use the Composition API only: `<script setup lang="ts">`, no Options API.

### Add a new page

Example: an **Invoices** page at `/invoices`, shown in the *Content* menu group. Use the key `invoices` everywhere. The menu, routing and home page all look it up by that key.

**1. Create the page folder** `src/pages/Invoices/`

`nb.json`, `nn.json`, `en.json` must have the same keys. Here is `en.json`:
```json
{ "title": "Invoices", "intro": "All invoices for the current year.", "reload": "Reload" }
```

`useInvoicesPage.ts` holds the logic:
```ts
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { usePageText } from '../../i18n/usePageText';
import { useInvoicesStore } from '../../stores/invoices/invoices';
import { toast } from '../../stores/ui/ui';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useInvoicesPage() {
  const { t } = usePageText('invoices', { nb, nn, en });   // namespace = page key
  const store = useInvoicesStore();
  const { items, status } = storeToRefs(store);            // keeps reactivity when destructuring
  const reload = async () => {
    try { await store.fetchInvoices(); }
    catch (e) { toast.error(t('common:table.failed', { error: (e as Error).message })); }
  };
  onMounted(() => { if (store.status === 'idle') void reload(); });
  return { t, items, status, reload };
}
```

`InvoicesPage.vue` only renders:
```vue
<script setup lang="ts">
import PageShell from '../PageShell.vue';
import Button from '../../components/Buttons/Button.vue';
import Spinner from '../../components/Spinner/Spinner.vue';
import { useInvoicesPage } from './useInvoicesPage';

const { t, items, status, reload } = useInvoicesPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <Button @click="reload">{{ t('reload') }}</Button>
    <Spinner v-if="status === 'loading'" :label="t('common:loading')" />
    <ul v-else>
      <li v-for="i in items" :key="i.id">{{ i.customer }}</li>
    </ul>
  </PageShell>
</template>
```
`PageShell` gives you the standard container and the `<h1>`. Every page needs an `<h1>`. For big lists use `components/Table/DataTable.vue`, as `pages/Table/` does.

**2. Menu label.** Add `"invoices": "Invoices"` under `menu` in **all three** `src/i18n/locales/{nb,nn,en}.json`.

**3. Home page card.** Add `"invoices": "…"` under `desc` in `src/pages/Home/{nb,nn,en}.json`. The home page shows a card for every page in `ALL_PAGES`.

**4. Menu entry** in `src/navigation.ts`:
```ts
{ key: 'content', children: [/* … */, { key: 'invoices', path: '/invoices' }] },
// or as a top-level item without a dropdown:
{ key: 'invoices', path: '/invoices' },
```
For a new dropdown group, add `{ key: 'finance', children: [...] }` and a `menu.finance` label.

**5. Route** in `src/router.ts`: import the page and add it to `PAGES` under the same key:
```ts
import InvoicesPage from './pages/Invoices/InvoicesPage.vue';
export const PAGES: Record<string, Component> = { /* … */, invoices: InvoicesPage };
```
The route itself is generated from `ALL_PAGES`, so you don't add it to the `routes` array. Keep the import eager (no `() => import(...)`): the router's page imports fix the order of the component CSS in the bundle.

**6. State: pick the smallest scope that works**

| The state is… | Use |
|---|---|
| only needed while the page is open (open/closed, a toggle) | `ref(...)` in `useInvoicesPage` |
| a form the user fills in | `useForm(formId, INITIAL, validate)` from `src/composables/useForm.ts`. Drafts survive navigation; see `pages/Forms/useFormsPage.ts` |
| data from an API, or state shared across pages / kept when you navigate away | a Pinia store (below) |

New store in `src/stores/invoices/invoices.ts` (setup-store style, like `stores/table/table.ts`):
```ts
import { defineStore } from 'pinia';
import { ref } from 'vue';

export interface Invoice { id: string; customer: string; amount: number }
export type InvoicesStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export const useInvoicesStore = defineStore('invoices', () => {
  const items = ref<Invoice[]>([]);
  const status = ref<InvoicesStatus>('idle');
  const error = ref<string | null>(null);

  async function fetchInvoices() {
    status.value = 'loading'; error.value = null;
    try {
      const res = await fetch('/api/invoices');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      items.value = (await res.json()) as Invoice[];
      status.value = 'succeeded';
    } catch (e) {
      status.value = 'failed'; error.value = (e as Error).message; throw e;
    }
  }

  return { items, status, error, fetchInvoices };
});
```
Pinia needs no registration: the store exists the first time `useInvoicesStore()` is called. Return every `ref` you want Pinia to track. Put filtering and sorting in a `computed` inside the store, as `stores/table/table.ts` does (`visibleRows`). For language-aware sorting, read `useLanguageStore().locale` in that computed and use `Intl.Collator`. For large lists (thousands of rows), use `shallowRef` instead of `ref`, as is done for the table rows.

Show results with `toast.success(...)`/`toast.error(...)` from `stores/ui/ui.ts`. To block the whole page during a long operation, call `useUiStore().showOverlay(text)` / `hideOverlay()` (see `pages/Spinner/useSpinnerPage.ts`).

**7. New components (optional).** Put them in `src/components/<Name>/` with their own `.css` (imported from the `.vue` file: `import './Name.css'`) and `.test.ts`. Use only the design system CSS variables (`var(--primary)`, `var(--radius-lg)`, …), never hard-coded colours. Don't edit the component CSS files that came from the design system, because the next scaffold overwrites them. Put new styles in your own files or in `src/styles/app.css`.

**8. Tests.** Test the store the way `stores/table/table.test.ts` does: call `useInvoicesStore()` directly (`src/test/setup.ts` gives each test a fresh Pinia). Stub the network with `vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify([...]))))`. Test the page with `await renderApp(InvoicesPage, { path: '/invoices' })` from `src/test/render.ts` (adds Pinia and a memory router), as `components/Header/TopMenu.test.ts` does. The default test language is `nb`.

**9. Check:** run `npm test` and `npm run build`. The build runs `vue-tsc` in strict mode and fails on unused imports, variables or parameters (`noUnusedLocals`, `noUnusedParameters`).

**Checklist:** page folder (view + composable + 3 language files) · `menu.<key>` ×3 · Home `desc.<key>` ×3 · `NAV` · `PAGES` · store (if needed) · tests.

### Hide or remove a page

Routes are generated from `NAV`, so what you change depends on how hidden the page should be:

| Goal | Do this |
|---|---|
| **Remove from menu and URL** (keep the code) | Delete or comment out the entry in `NAV` (`src/navigation.ts`). The menu item, home card and route all disappear. The URL then falls through to the catch-all `/:pathMatch(.*)*` route and shows the home page. The `PAGES` entry can stay. |
| **Hide from menu but keep the URL working** (e.g. a link from an email or a page under construction) | Remove the entry from `NAV`, then add the route by hand in `src/router.ts`, before the catch-all route: `{ path: '/invoices', name: 'invoices', component: InvoicesPage }`. No menu item will be highlighted on that page. |
| **Hide a whole dropdown group** | Delete the group object (`{ key: 'content', children: [...] }`) from `NAV`. |
| **Delete permanently** | Do the first row, then delete `src/pages/<Name>/`, its import and `PAGES` entry in `router.ts`, `menu.<key>` in the 3 common locale files, `desc.<key>` in the 3 Home files, and the store folder in `src/stores/` if no other page uses it. Then run `npm test && npm run build`. |
| **Hide one page per environment / feature flag** | Filter `NAV` before exporting. For a top-level item: `.filter((e) => e.key !== 'invoices' \|\| import.meta.env.VITE_SHOW_INVOICES === 'true')`, and set `VITE_SHOW_INVOICES=true` in `.env.local`. `ALL_PAGES`, the routes and the home cards follow automatically. |

The Home page links to `/colors` and `/buttons` from its hero buttons. If you hide those pages, update `src/pages/Home/HomePage.vue` too. Some component tests (for example `components/Header/TopMenu.test.ts` uses `/forms`) and `verify.mjs` expect the demo pages, so update those tests when you remove a demo page.
