import { computed } from 'vue';
import { usePageText } from '../../i18n/usePageText';
import type { TabItem } from '../../components/Tabs/Tabs.vue';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useTabsPage() {
  const { t } = usePageText('tabs', { nb, nn, en });
  const items = computed<TabItem[]>(() => [
    { id: 'overview', label: t('overview'), content: t('overviewText') },
    { id: 'details', label: t('details'), content: t('detailsText') },
    { id: 'history', label: t('history'), content: t('historyText') },
    { id: 'disabled', label: t('disabled'), disabled: true },
  ]);
  const demos = [{ key: 'underline' }, { key: 'bordered', variant: 'bordered' }, { key: 'primary', variant: 'bordered', color: 'primary' }, { key: 'filled', variant: 'filled' }, { key: 'pills', variant: 'pills' }] as const;
  return { t, items, demos };
}
