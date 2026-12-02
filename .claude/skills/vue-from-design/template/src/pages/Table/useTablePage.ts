import { computed, onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { usePageText } from '../../i18n/usePageText';
import { useLanguageStore } from '../../stores/language/language';
import { useTableStore } from '../../stores/table/table';
import { DEPARTMENTS, type PersonRow } from '../../stores/table/demoData';
import { toast } from '../../stores/ui/ui';
import { config } from '../../theme/config';
import type { Column } from '../../components/Table/DataTable.vue';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useTablePage() {
  const { t } = usePageText('table', { nb, nn, en });
  const table = useTableStore();
  const language = useLanguageStore();
  const { tablePage: view } = storeToRefs(table);

  const load = async (fail = false) => {
    try {
      const rows = await table.fetchRows(config.table.demoRows, fail);
      toast.success(t('common:table.loaded', { count: rows.length }));
    } catch (e) {
      toast.error(t('common:table.failed', { error: (e as Error).message }));
    }
  };
  onMounted(() => { if (table.status === 'idle') void load(); });

  const fmt = computed(() => ({
    money: new Intl.NumberFormat(language.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    date: new Intl.DateTimeFormat(language.locale, { year: 'numeric', month: 'short', day: 'numeric' }),
    int: new Intl.NumberFormat(language.locale),
  }));
  const columns = computed<Column<PersonRow>[]>(() => [
    { key: 'id', label: t('c.id'), align: 'right', format: (r) => fmt.value.int.format(r.id) },
    { key: 'name', label: t('c.name') },
    { key: 'city', label: t('c.city') },
    { key: 'department', label: t('c.department') },
    { key: 'salary', label: t('c.salary'), align: 'right', format: (r) => fmt.value.money.format(r.salary) },
    { key: 'started', label: t('c.started'), format: (r) => fmt.value.date.format(new Date(r.started)) },
    { key: 'active', label: t('c.active') }, // rendered as a badge by the page (cell-active slot)
  ]);
  const head = computed(() => [t('c.name'), t('c.city'), t('c.active'), t('c.salary')]);
  const sample = computed(() => view.value.rows.slice(0, 4).map((r) => [r.name, r.city, r.active, fmt.value.money.format(r.salary)]));

  return { t, table, view, columns, head, sample, departments: DEPARTMENTS, pageSizes: config.table.pageSizes, load };
}
