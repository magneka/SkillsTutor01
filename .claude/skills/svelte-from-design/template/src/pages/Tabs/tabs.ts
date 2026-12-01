import { pageText } from '../../lib/i18n/i18n.svelte';
import type { TabItem } from '../../lib/components/Tabs/Tabs.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createTabsPage() {
  const t = pageText('tabs', { nb, nn, en });
  return {
    t,
    /** A getter, so the labels follow the language. */
    get items(): TabItem[] {
      return [
        { id: 'overview', label: t('overview'), content: t('overviewText') },
        { id: 'details', label: t('details'), content: t('detailsText') },
        { id: 'history', label: t('history'), content: t('historyText') },
        { id: 'disabled', label: t('disabled'), disabled: true },
      ];
    },
  };
}
