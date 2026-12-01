import { usePageText } from '../../i18n/usePageText';
import type { TabItem } from '../../components/Tabs/Tabs';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useTabsPage() {
  const { t } = usePageText('tabs', { nb, nn, en });
  const items: TabItem[] = [
    { id: 'overview', label: t('overview'), content: <p>{t('overviewText')}</p> },
    { id: 'details', label: t('details'), content: <p>{t('detailsText')}</p> },
    { id: 'history', label: t('history'), content: <p>{t('historyText')}</p> },
    { id: 'disabled', label: t('disabled'), content: null, disabled: true },
  ];
  return { t, items };
}
