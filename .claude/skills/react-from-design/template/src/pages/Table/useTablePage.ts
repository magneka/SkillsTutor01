import { useCallback, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import { usePageText } from '../../i18n/usePageText';
import { useAppDispatch, useAppSelector } from '../../reduxstore/hooks';
import { selectLocale } from '../../reduxstore/language/languageSlice';
import { fetchRows, selectTablePage, setDepartment, setPage, setPageSize, setSearch, toggleSort, type SortKey } from '../../reduxstore/table/tableSlice';
import { DEPARTMENTS } from '../../reduxstore/table/demoData';
import { config } from '../../theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useTablePage() {
  const { t } = usePageText('table', { nb, nn, en });
  const dispatch = useAppDispatch();
  const locale = useAppSelector(selectLocale);
  const table = useAppSelector((s) => s.table);
  const view = useAppSelector((s) => selectTablePage(s, locale));

  const load = useCallback(async (fail = false) => {
    const r = await dispatch(fetchRows({ count: config.table.demoRows, fail }));
    if (fetchRows.fulfilled.match(r)) toast.success(t('common:table.loaded', { count: r.payload.length }));
    else toast.error(t('common:table.failed', { error: r.error.message }));
  }, [dispatch, t]);

  useEffect(() => { if (table.status === 'idle') void load(); }, [table.status, load]);

  const fmt = useMemo(() => ({
    money: new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    date: new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }),
    int: new Intl.NumberFormat(locale),
  }), [locale]);

  return {
    t, fmt, view, table, departments: DEPARTMENTS, pageSizes: config.table.pageSizes, load,
    onSort: (k: SortKey) => dispatch(toggleSort(k)),
    onSearch: (s: string) => dispatch(setSearch(s)),
    onDepartment: (d: string) => dispatch(setDepartment(d)),
    onPage: (p: number) => dispatch(setPage(p)),
    onPageSize: (n: number) => dispatch(setPageSize(n)),
  };
}
