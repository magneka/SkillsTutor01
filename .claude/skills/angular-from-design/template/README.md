# {{NAME}} design system (Angular)

Generated from `{{SOURCE}}` by the angular-from-design skill.

- `npm start` – dev server (ng serve, http://localhost:4200)
- `npm test` – unit tests (ng test, Vitest)
- `npm run build` – type-check and build to dist/

Change colours, fonts, corner radius, table page sizes and languages in **src/design.config.json**.
Texts: `src/app/i18n/locales/*.json` (shared) and `src/app/pages/<page>/{nb,nn,en}.json` (per page).

## Developer guide

### Where things live

| What | Where |
|---|---|
| Menu (groups, order, paths) | `src/app/navigation.ts` – `NAV` (`ALL_PAGES` is the flat list of pages) |
| Routes (path → page component) | `src/app/app.routes.ts` – `routes`, one lazy `loadComponent` per page. Routes are **not** generated from `NAV` |
| App shell (header, footer, toasts, overlay) | `src/app/app.html` / `app.ts`; router setup in `src/app/app.config.ts` |
| Pages | `src/app/pages/<page>/` – `<page>-page.ts` (class with state and handlers), `<page>-page.html` (template), `nb/nn/en.json` (texts) |
| Page wrapper | `src/app/pages/page-shell.ts` – `<ds-page-shell>` (container + `<h1>`) and `<ds-demo>` |
| Reusable components | `src/app/components/<family>/` – `<name>.ts`, `<name>.html`, `<family>.spec.ts`; one `<family>.css` per family |
| Global state (stores) | `src/app/store/<name>.store.ts` – `@Injectable({ providedIn: 'root' })` classes holding `signal()`s and `computed()`s |
| Toasts + loading overlay | `src/app/store/ui.store.ts` – `UiStore` |
| Form state + validation | `src/app/forms/create-form.ts` – `createForm()` (drafts are kept in `FormsStore`, `store/forms.store.ts`) |
| Texts | `src/app/i18n/i18n.ts` – `pageText()` for a page, `commonText()` for shared texts in `src/app/i18n/locales/{nb,nn,en}.json` (namespace `common`) |
| Language + locale | `src/app/store/language.store.ts` – `LanguageStore.current()`, `.locale()` (`nb-NO`, `nn-NO`, `en-GB`) |
| Brand (colours, fonts, radius, languages, table sizes) | `src/design.config.json` → `src/app/theme/config.ts` |
| CSS order | `angular.json` → `styles` (design system → components → surfaces → `app.css` → `theme.css`) |
| Test helper | `src/app/testing/setup.ts` – `setup(HostComponent)` |

How a request flows: **URL** → `app.routes.ts` → `<page>-page.ts` (lazy loaded) → the class gets texts with `pageText(...)` and stores with `inject(...)` → `<page>-page.html` reads signals (`store.items()`) and renders components from `src/app/components`.

Rule of thumb: the page class holds state and handlers, the `.html` file only renders. Logic you want to unit test without the DOM goes in a store (or a plain function next to it, like `filterSort` in `table.store.ts`).

The app is standalone (no NgModules) and zoneless: the view updates when a signal it reads changes. Keep state in signals, not plain fields, or the page won't re-render.

### Add a new page

Example: an **Invoices** page at `/invoices`, shown in the *Content* menu group. Use the key `invoices` everywhere. The menu and the home page look it up by that key.

**1. Create the page folder** `src/app/pages/invoices/`

`nb.json`, `nn.json`, `en.json` must have the same keys. Here is `en.json`:
```json
{ "title": "Invoices", "intro": "All invoices for the current year.", "reload": "Reload", "failed": "Could not load invoices: {{error}}" }
```

`invoices-page.ts` holds the state and handlers:
```ts
import { Component, inject } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { InvoicesStore } from '../../store/invoices.store';
import { UiStore } from '../../store/ui.store';
import { Button } from '../../components/buttons/button';
import { Spinner } from '../../components/spinner/spinner';
import { PageShell } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-invoices-page', imports: [Button, Spinner, PageShell], templateUrl: './invoices-page.html' })
export class InvoicesPage {
  protected readonly t = pageText('invoices', { nb, nn, en });   // namespace = page key
  protected readonly invoices = inject(InvoicesStore);
  readonly #ui = inject(UiStore);

  constructor() { if (this.invoices.status() === 'idle') void this.load(); }

  protected async load(): Promise<void> {
    const r = await this.invoices.fetchInvoices();
    if (!r.ok) this.#ui.error(this.t('failed', { error: r.error }));
  }
}
```
`pageText()` and `inject()` only work in a field initializer or the constructor (injection context).

`invoices-page.html` only renders:
```html
<ds-page-shell [heading]="t('title')" [intro]="t('intro')">
  <button ds-button icon="download" [loading]="invoices.status() === 'loading'" (click)="load()">{{ t('reload') }}</button>
  @if (invoices.status() === 'loading') {
    <ds-spinner [label]="t('common:loading')" />
  } @else {
    <ul>@for (i of invoices.sorted(); track i.id) {<li>{{ i.customer }}</li>}</ul>
  }
</ds-page-shell>
```
`<ds-page-shell>` gives you the standard container and the `<h1>`. Every page needs an `<h1>`. Shared texts are reached with the `common:` prefix.

**2. Menu label.** Add `"invoices": "Invoices"` under `menu` in **all three** `src/app/i18n/locales/{nb,nn,en}.json`.

**3. Home page card.** Add `"invoices": "…"` under `desc` in `src/app/pages/home/{nb,nn,en}.json`. The home page shows a card for every page in `ALL_PAGES`.

**4. Menu entry** in `src/app/navigation.ts`:
```ts
{ key: 'content', children: [/* … */, { key: 'invoices', path: '/invoices' }] },
// or as a top-level item without a dropdown:
{ key: 'invoices', path: '/invoices' },
```
For a new dropdown group, add `{ key: 'finance', children: [...] }` and a `menu.finance` label.

**5. Route** in `src/app/app.routes.ts`, before the `'**'` route:
```ts
{ path: 'invoices', loadComponent: () => import('./pages/invoices/invoices-page').then((m) => m.InvoicesPage) },
```
The path has no leading `/` here, but it does in `NAV`. Without this line the menu link exists but the URL falls through to `'**'` and redirects to the home page.

**6. State: pick the smallest scope that works**

| The state is… | Use |
|---|---|
| only needed while the page is open (open/closed, a toggle) | a `signal()` field in the page class, e.g. `busy = signal(false)` in `pages/spinner/spinner-page.ts` |
| a form the user fills in | `createForm(formId, INITIAL, validate)` from `src/app/forms/create-form.ts`. Drafts survive navigation; see `pages/forms/forms-page.ts` and `profile-form.ts` |
| data from an API, or state shared across pages / kept when you navigate away | a root store (below) |

New store in `src/app/store/invoices.store.ts`:
```ts
import { Injectable, computed, inject, signal } from '@angular/core';
import { LanguageStore } from './language.store';

export interface Invoice { id: string; customer: string; amount: number }
export type LoadResult = { ok: true; count: number } | { ok: false; error: string };

/** Invoices from the API. A root store, so the list is kept when you leave the page. */
@Injectable({ providedIn: 'root' })
export class InvoicesStore {
  readonly #language = inject(LanguageStore);
  readonly items = signal<Invoice[]>([]);
  readonly status = signal<'idle' | 'loading' | 'succeeded' | 'failed'>('idle');
  readonly error = signal<string | null>(null);
  /** Sorted by customer with the current language's rules (Æ Ø Å after Z in nb/nn). */
  readonly sorted = computed(() => {
    const c = new Intl.Collator(this.#language.locale());
    return [...this.items()].sort((a, b) => c.compare(a.customer, b.customer));
  });

  async fetchInvoices(): Promise<LoadResult> {
    this.status.set('loading'); this.error.set(null);
    try {
      const res = await fetch('/api/invoices');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const items = (await res.json()) as Invoice[];
      this.items.set(items); this.status.set('succeeded');
      return { ok: true, count: items.length };
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      this.status.set('failed'); this.error.set(error);
      return { ok: false, error };
    }
  }
}
```
There is no registration step: `providedIn: 'root'` makes it a singleton the first time something injects it. This is the same pattern as `TableStore` (`store/table.store.ts`), which also shows search, sort and paging as `computed()` signals. Replace large arrays as a whole with `.set(...)`; don't mutate them in place, or `computed()` won't notice.

The template does not set up `HttpClient`. `fetch` is enough. If you prefer `HttpClient` (interceptors, `httpResource`), add `provideHttpClient()` to `providers` in `src/app/app.config.ts` first.

Show results with `inject(UiStore).success(...)` / `.error(...)` / `.info(...)` (toasts). To block the whole page during a long operation, use `showOverlay(text)` / `hideOverlay()` on `UiStore`.

**7. New components (optional).** Put them in `src/app/components/<family>/` as standalone components with a `.ts`, `.html` and `.spec.ts`. Use only the design system CSS variables (`var(--primary)`, `var(--radius-lg)`, …), never hard-coded colours. The component CSS in this template is global, not per component: each `<family>.css` is listed in `angular.json` → `styles`. Don't edit the component CSS files that came from the design system, because the next scaffold overwrites them. Put new styles in `src/styles/app.css`, or in a new CSS file that you add to the `styles` list before `src/styles/surfaces.css`. A component-scoped `styleUrl` also works. Simple components are attribute selectors on native elements (`<button ds-button>`) so the DOM matches the design system's CSS; follow that.

**8. Tests.** Specs are `*.spec.ts` next to the code; Vitest globals (`describe`, `it`, `expect`, `vi`) need no import. Test a store with `TestBed.inject(...)`, the way `store/table.store.spec.ts` does; stub the network with `vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [...] })))`. Test a page or component by rendering it with `setup()` from `src/app/testing/setup.ts` (returns `$`, `$$`, `click`, `type`, `stable`); see `components/header/top-menu.spec.ts`. The default test language is `nb`.

**9. Check:** run `npm test` and `npm run build`. The build is strict: `strictTemplates`, `noUnusedLocals`/`noUnusedParameters`, and Angular's extended diagnostics are errors. So an unused import, or a component in `imports: [...]` that the template doesn't use, fails the build.

**Checklist:** page folder (`.ts` + `.html` + 3 language files) · `menu.<key>` ×3 · Home `desc.<key>` ×3 · `NAV` · route in `app.routes.ts` · store (if needed) · tests.

### Hide or remove a page

The menu (`NAV`) and the routes (`app.routes.ts`) are separate lists, so you can hide a page from one without the other:

| Goal | Do this |
|---|---|
| **Remove from menu and URL** (keep the code) | Delete or comment out the entry in `NAV` (`src/app/navigation.ts`) **and** its line in `src/app/app.routes.ts`. The menu item and home card disappear, and the URL redirects to the home page through the `'**'` route. The page is no longer in the bundle. |
| **Hide from menu but keep the URL working** (e.g. a link from an email or a page under construction) | Delete the entry from `NAV` only. The route stays, so `/invoices` still works. No menu item is highlighted on that page, and its home card disappears. |
| **Hide a whole dropdown group** | Delete the group object (`{ key: 'content', children: [...] }`) from `NAV`. Its pages' URLs keep working until you also delete their routes. |
| **Delete permanently** | Do the first row, then delete `src/app/pages/<page>/`, `menu.<key>` in the 3 common locale files, `desc.<key>` in the 3 home files, and the store (and its spec) if no other page uses it. Then run `npm test && npm run build`. |
| **Show a page only in development** | In `navigation.ts`, `import { isDevMode } from '@angular/core'` and add the entry as `...(isDevMode() ? [{ key: 'invoices', path: '/invoices' }] : [])`. Guard the route too: `{ path: 'invoices', canMatch: [() => isDevMode()], loadComponent: … }`. `npm start` is a development build; `npm run build` is production. |

Things to watch out for:
- The home page's hero buttons link to `/colors` and `/buttons` (`src/app/pages/home/home-page.html`). If you hide those pages, update the buttons too.
- `src/app/components/header/top-menu.spec.ts` expects the three template groups and navigates to `/dashboard` and `/tabs`. If you add or remove a group, or remove those pages, update that test.
- The footer columns come from `nav` in `design.config.json` (the brand site's menu labels), not from `NAV`. Changing `NAV` doesn't change the footer.
- A missing text key shows up as the raw key (e.g. `desc.invoices`) instead of failing the build. Check all three languages with the language switcher.
