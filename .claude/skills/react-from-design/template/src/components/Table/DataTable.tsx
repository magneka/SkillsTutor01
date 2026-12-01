import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../Icon/Icon';
import { Spinner } from '../Spinner/Spinner';
import { Pagination } from './Pagination';
import './Table.css';

export interface Column<T> { key: keyof T & string; label: string; align?: 'left' | 'right'; render?: (row: T) => ReactNode; sortable?: boolean }

export interface DataTableProps<T extends { id: number | string }> {
  columns: Column<T>[];
  /** Rows of the current page — already filtered and sorted by the store. */
  rows: T[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
  pageSizes: number[];
  sort: { key: string; dir: 'asc' | 'desc' } | null;
  search: string;
  loading?: boolean;
  /** Extra filter controls shown in the toolbar (e.g. a department select). */
  filters?: ReactNode;
  caption: string;
  onSort: (key: keyof T & string) => void;
  onSearch: (term: string) => void;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}

/** Presentational table: search, filters, sortable headers, page-size select and pagination. No data logic inside. */
export function DataTable<T extends { id: number | string }>(p: DataTableProps<T>) {
  const { t } = useTranslation();
  const from = p.total ? (p.page - 1) * p.pageSize + 1 : 0, to = Math.min(p.page * p.pageSize, p.total);
  return (
    <div className="table-card">
      <div className="table-toolbar">
        <input type="search" value={p.search} placeholder={t('table.search')} aria-label={t('table.search')} onChange={(e) => p.onSearch(e.target.value)} />
        {p.filters}
        <span className="badge badge-neutral" aria-live="polite">{t('table.rowsCount', { count: p.total })}</span>
      </div>
      <div className="table-wrap" aria-busy={p.loading || undefined}>
        <table className="table table-hover table-stack">
          <caption className="sr-only">{p.caption}</caption>
          <thead>
            <tr>
              {p.columns.map((c) => {
                const dir = p.sort?.key === c.key ? (p.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';
                return (
                  <th key={c.key} scope="col" aria-sort={dir} style={c.align === 'right' ? { textAlign: 'right' } : undefined}>
                    {c.sortable === false ? c.label : (
                      <button type="button" className="sort-btn" aria-label={t('table.sortBy', { col: c.label })} onClick={() => p.onSort(c.key)}>
                        {c.label}<Icon name="sort" />
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {p.loading ? (
              <tr><td colSpan={p.columns.length} className="text-center"><Spinner label={t('table.loading')} /> {t('table.loading')}</td></tr>
            ) : p.rows.length ? p.rows.map((r) => (
              <tr key={r.id}>
                {p.columns.map((c) => <td key={c.key} data-label={c.label} style={c.align === 'right' ? { textAlign: 'right' } : undefined}>{c.render ? c.render(r) : String(r[c.key] ?? '')}</td>)}
              </tr>
            )) : (
              <tr><td colSpan={p.columns.length} className="text-center text-muted">{t('table.noRows')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        <label>{t('table.rows')}{' '}
          <select value={p.pageSize} onChange={(e) => p.onPageSize(Number(e.target.value))}>{p.pageSizes.map((n) => <option key={n} value={n}>{n}</option>)}</select>
        </label>
        <span>{t('table.range', { from, to, total: p.total })}</span>
        <Pagination page={p.page} pageCount={p.pageCount} onChange={p.onPage} />
      </div>
    </div>
  );
}
