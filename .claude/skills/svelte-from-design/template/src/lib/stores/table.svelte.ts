import { config } from '../theme/config';
import { language } from './language.svelte';
import { generateRows, type PersonRow } from './demoData';

export type SortKey = keyof PersonRow;
export interface SortState { key: SortKey; dir: 'asc' | 'desc' }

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

/** Table data + sort/filter/paging. Filtering and sorting happen here (memoized $derived), the DataTable component is presentational. */
export class TableStore {
  /** $state.raw: 10 000 rows are replaced as a whole, never deep-proxied (fast). */
  rows = $state.raw<PersonRow[]>([]);
  status = $state<'idle' | 'loading' | 'succeeded' | 'failed'>('idle');
  error = $state<string | null>(null);
  search = $state('');
  department = $state('');
  sort = $state<SortState | null>(null);
  page = $state(1);
  pageSize = $state(config.table.defaultPageSize);

  /** Visible rows for the current language. */
  visible = $derived.by(() => filterSort(this.rows, this.search, this.department, this.sort, language.locale));
  /** The current page of the visible rows. */
  view = $derived.by(() => {
    const pageCount = Math.max(1, Math.ceil(this.visible.length / this.pageSize));
    const page = Math.min(this.page, pageCount);
    return { rows: this.visible.slice((page - 1) * this.pageSize, page * this.pageSize), total: this.visible.length, page, pageCount };
  });

  setRows(rows: PersonRow[]) { this.rows = rows; this.status = 'succeeded'; this.page = 1; }
  setSearch(s: string) { this.search = s; this.page = 1; }
  setDepartment(d: string) { this.department = d; this.page = 1; }
  toggleSort(key: SortKey) {
    this.sort = this.sort?.key === key ? { key, dir: this.sort.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' };
    this.page = 1;
  }
  setPage(p: number) { this.page = p; }
  setPageSize(n: number) { this.pageSize = n; this.page = 1; }

  /** Simulated API call: resolves with demo rows after a short delay, or fails on request. */
  async fetchRows({ count, fail = false }: { count: number; fail?: boolean }): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
    this.status = 'loading'; this.error = null;
    await new Promise((r) => setTimeout(r, 700));
    if (fail) { this.status = 'failed'; this.error = 'HTTP 503'; return { ok: false, error: this.error }; }
    const rows = generateRows(count);
    this.setRows(rows);
    return { ok: true, count: rows.length };
  }
}

export const table = new TableStore();
