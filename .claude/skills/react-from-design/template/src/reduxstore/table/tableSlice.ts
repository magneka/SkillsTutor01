import { createAsyncThunk, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { config } from '../../theme/config';
import { generateRows, type PersonRow } from './demoData';
import type { RootState } from '../store';

export type SortKey = keyof PersonRow;
export interface SortState { key: SortKey; dir: 'asc' | 'desc' }

interface TableState {
  rows: PersonRow[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  search: string;
  department: string;
  sort: SortState | null;
  page: number;
  pageSize: number;
}

const initialState: TableState = {
  rows: [], status: 'idle', error: null, search: '', department: '', sort: null, page: 1, pageSize: config.table.defaultPageSize,
};

/** Simulated API call: resolves with demo rows after a short delay, or fails on request. */
export const fetchRows = createAsyncThunk('table/fetchRows', async ({ count, fail = false }: { count: number; fail?: boolean }) => {
  await new Promise((r) => setTimeout(r, 700));
  if (fail) throw new Error('HTTP 503');
  return generateRows(count);
});

const tableSlice = createSlice({
  name: 'table',
  initialState,
  reducers: {
    setSearch(state, a: PayloadAction<string>) { state.search = a.payload; state.page = 1; },
    setDepartment(state, a: PayloadAction<string>) { state.department = a.payload; state.page = 1; },
    toggleSort(state, a: PayloadAction<SortKey>) {
      state.sort = state.sort?.key === a.payload ? { key: a.payload, dir: state.sort.dir === 'asc' ? 'desc' : 'asc' } : { key: a.payload, dir: 'asc' };
      state.page = 1;
    },
    setPage(state, a: PayloadAction<number>) { state.page = a.payload; },
    setPageSize(state, a: PayloadAction<number>) { state.pageSize = a.payload; state.page = 1; },
  },
  extraReducers: (b) => {
    b.addCase(fetchRows.pending, (s) => { s.status = 'loading'; s.error = null; })
      .addCase(fetchRows.fulfilled, (s, a) => { s.status = 'succeeded'; s.rows = a.payload; s.page = 1; })
      .addCase(fetchRows.rejected, (s, a) => { s.status = 'failed'; s.error = a.error.message ?? 'Error'; });
  },
});

export const { setSearch, setDepartment, toggleSort, setPage, setPageSize } = tableSlice.actions;
export default tableSlice.reducer;

// ---------- selectors: filtering and sorting happen here, in the store layer (memoized) ----------
const selectTable = (s: RootState) => s.table;
const selectLocaleArg = (_: RootState, locale: string) => locale;

/** Rows filtered by search + department and sorted with the locale's collation (Æ Ø Å after Z in nb/nn, Å near A in en). */
export const selectVisibleRows = createSelector(
  [(s: RootState) => s.table.rows, (s: RootState) => s.table.search, (s: RootState) => s.table.department, (s: RootState) => s.table.sort, selectLocaleArg],
  (rows, search, department, sort, locale) => {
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
  },
);

export const selectTablePage = createSelector([selectVisibleRows, selectTable], (visible, t) => {
  const pageCount = Math.max(1, Math.ceil(visible.length / t.pageSize));
  const page = Math.min(t.page, pageCount);
  return { rows: visible.slice((page - 1) * t.pageSize, page * t.pageSize), total: visible.length, page, pageCount };
});
