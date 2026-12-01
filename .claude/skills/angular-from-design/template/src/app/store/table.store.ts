import { Injectable, computed, inject, signal } from '@angular/core';
import { config } from '../theme/config';
import { LanguageStore } from './language.store';
import { generateRows, type PersonRow } from './demo-data';

export type SortKey = keyof PersonRow;
export interface SortState { key: SortKey; dir: 'asc' | 'desc' }
export type FetchResult = { ok: true; count: number } | { ok: false; error: string };

/** Rows filtered by search + department and sorted with the locale's collation (Æ Ø Å after Z in nb/nn, Å near A in en). */
export function filterSort(rows: PersonRow[], search: string, department: string, sort: SortState | null, locale: string): PersonRow[] {
  const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true });
  const num = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const date = new Intl.DateTimeFormat(locale);
  const term = search.trim().toLocaleLowerCase(locale);
  let out = department ? rows.filter((r) => r.department === department) : rows;
  if (term) {
    out = out.filter((r) => [r.name, r.city, r.department, String(r.id), num.format(r.salary), date.format(new Date(r.started))]
      .some((v) => v.toLocaleLowerCase(locale).includes(term)));
  }
  if (sort) {
    const { key, dir } = sort, m = dir === 'asc' ? 1 : -1;
    out = [...out].sort((a, b) => {
      const x = a[key], y = b[key];
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * m;
      if (typeof x === 'boolean' && typeof y === 'boolean') return (Number(x) - Number(y)) * m;
      return collator.compare(String(x), String(y)) * m;
    });
  }
  return out;
}

/** Table data + sort/filter/paging. Filtering and sorting happen here (memoized computed signals); <ds-data-table> is presentational. */
@Injectable({ providedIn: 'root' })
export class TableStore {
  readonly #language = inject(LanguageStore);
  /** 10 000 rows, replaced as a whole (signals compare by reference, so this stays fast). */
  readonly rows = signal<PersonRow[]>([]);
  readonly status = signal<'idle' | 'loading' | 'succeeded' | 'failed'>('idle');
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly department = signal('');
  readonly sort = signal<SortState | null>(null);
  readonly page = signal(1);
  readonly pageSize = signal(config.table.defaultPageSize);

  /** Visible rows for the current language. */
  readonly visible = computed(() => filterSort(this.rows(), this.search(), this.department(), this.sort(), this.#language.locale()));
  /** The current page of the visible rows. */
  readonly view = computed(() => {
    const visible = this.visible(), size = this.pageSize();
    const pageCount = Math.max(1, Math.ceil(visible.length / size));
    const page = Math.min(this.page(), pageCount);
    return { rows: visible.slice((page - 1) * size, page * size), total: visible.length, page, pageCount };
  });

  setRows(rows: PersonRow[]): void { this.rows.set(rows); this.status.set('succeeded'); this.page.set(1); }
  setSearch(s: string): void { this.search.set(s); this.page.set(1); }
  setDepartment(d: string): void { this.department.set(d); this.page.set(1); }
  toggleSort(key: SortKey): void {
    const cur = this.sort();
    this.sort.set(cur?.key === key ? { key, dir: cur.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' });
    this.page.set(1);
  }
  setPage(p: number): void { this.page.set(p); }
  setPageSize(n: number): void { this.pageSize.set(n); this.page.set(1); }

  /** Simulated API call: resolves with demo rows after a short delay, or fails on request. */
  async fetchRows({ count, fail = false, delay = 700 }: { count: number; fail?: boolean; delay?: number }): Promise<FetchResult> {
    this.status.set('loading'); this.error.set(null);
    await new Promise((r) => setTimeout(r, delay));
    if (fail) { this.status.set('failed'); this.error.set('HTTP 503'); return { ok: false, error: 'HTTP 503' }; }
    const rows = generateRows(count);
    this.setRows(rows);
    return { ok: true, count: rows.length };
  }
}
