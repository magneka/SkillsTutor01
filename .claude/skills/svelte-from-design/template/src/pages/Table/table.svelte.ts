import { pageText } from '../../lib/i18n/i18n.svelte';
import { language } from '../../lib/stores/language.svelte';
import { table } from '../../lib/stores/table.svelte';
import { toast } from '../../lib/stores/ui.svelte';
import { DEPARTMENTS } from '../../lib/stores/demoData';
import { config } from '../../lib/theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createTablePage() {
  const t = pageText('table', { nb, nn, en });

  const load = async (fail = false) => {
    const r = await table.fetchRows({ count: config.table.demoRows, fail });
    if (r.ok) toast.success(t('common:table.loaded', { count: r.count }));
    else toast.error(t('common:table.failed', { error: r.error }));
  };
  if (table.status === 'idle') void load();

  const fmt = $derived({
    money: new Intl.NumberFormat(language.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    date: new Intl.DateTimeFormat(language.locale, { year: 'numeric', month: 'short', day: 'numeric' }),
    int: new Intl.NumberFormat(language.locale),
  });

  return { t, table, load, departments: DEPARTMENTS, pageSizes: config.table.pageSizes, get fmt() { return fmt; } };
}
