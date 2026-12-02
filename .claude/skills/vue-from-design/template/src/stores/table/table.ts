import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { config } from '../../theme/config';
import { useLanguageStore } from '../language/language';
import { generateRows, type PersonRow } from './demoData';

export type SortKey = keyof PersonRow;
export interface SortState { key: SortKey; dir: 'asc' | 'desc' }
export type TableStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/** Rows filtered by search + department and sorted with the locale's collation (Æ Ø Å after Z in nb/nn, Å near A in en). */
export function filterAndSort(rows: PersonRow[], search: string, department: string, sort: SortState | null, locale: string): PersonRow[] {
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

/** Simulated API call: resolves with demo rows after a short delay, or fails on request. */
export async function fetchDemoRows(count: number, fail = false): Promise<PersonRow[]> {
  await new Promise((r) => setTimeout(r, 700));
  if (fail) throw new Error('HTTP 503');
  return generateRows(count);
}

/**
 * Table data, search, filter, sort and paging. Filtering and sorting happen here, in the store (memoized computeds);
 * DataTable is presentational. Rows are a shallowRef: 10 000+ rows without deep reactivity.
 */
export const useTableStore = defineStore('table', () => {
  const rows = shallowRef<PersonRow[]>([]);
  const status = ref<TableStatus>('idle');
  const error = ref<string | null>(null);
  const search = ref('');
  const department = ref('');
  const sort = ref<SortState | null>(null);
  const page = ref(1);
  const pageSize = ref(config.table.defaultPageSize);
  const language = useLanguageStore();

  const visibleRows = computed(() => filterAndSort(rows.value, search.value, department.value, sort.value, language.locale));
  const tablePage = computed(() => {
    const visible = visibleRows.value;
    const pageCount = Math.max(1, Math.ceil(visible.length / pageSize.value));
    const p = Math.min(page.value, pageCount);
    return { rows: visible.slice((p - 1) * pageSize.value, p * pageSize.value), total: visible.length, page: p, pageCount };
  });

  function setRows(next: PersonRow[]) { rows.value = next; status.value = 'succeeded'; page.value = 1; }
  function setSearch(s: string) { search.value = s; page.value = 1; }
  function setDepartment(d: string) { department.value = d; page.value = 1; }
  function toggleSort(key: SortKey) {
    sort.value = sort.value?.key === key ? { key, dir: sort.value.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' };
    page.value = 1;
  }
  function setPage(p: number) { page.value = p; }
  function setPageSize(n: number) { pageSize.value = n; page.value = 1; }
  async function fetchRows(count: number, fail = false): Promise<PersonRow[]> {
    status.value = 'loading'; error.value = null;
    try { const r = await fetchDemoRows(count, fail); setRows(r); return r; }
    catch (e) { status.value = 'failed'; error.value = (e as Error).message ?? 'Error'; throw e; }
  }

  return { rows, status, error, search, department, sort, page, pageSize, visibleRows, tablePage, setRows, setSearch, setDepartment, toggleSort, setPage, setPageSize, fetchRows };
});
