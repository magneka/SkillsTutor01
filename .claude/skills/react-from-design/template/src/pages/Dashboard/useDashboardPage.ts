import { useMemo } from 'react';
import { usePageText } from '../../i18n/usePageText';
import { useAppSelector } from '../../reduxstore/hooks';
import { selectLocale } from '../../reduxstore/language/languageSlice';
import { generateRows } from '../../reduxstore/table/demoData';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';
import tnb from '../Table/nb.json';
import tnn from '../Table/nn.json';
import ten from '../Table/en.json';

export function useDashboardPage() {
  usePageText('table', { nb: tnb, nn: tnn, en: ten }); // column labels shared with the table page
  const { t } = usePageText('dashboard', { nb, nn, en });
  const locale = useAppSelector(selectLocale);
  const months = useMemo(() => Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(locale, { month: 'narrow' }).format(new Date(2025, m, 1))), [locale]);
  const n = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const recent = useMemo(() => generateRows(5, 7), []);
  return {
    t, months, recent,
    kpis: [
      { label: t('revenue'), value: `kr ${new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(1240000)}`, delta: `12,4 % ${t('vsLast')}`, trend: 'up' as const, icon: 'chart' as const },
      { label: t('users'), value: n.format(1284), delta: '8,1 %', trend: 'up' as const, icon: 'user' as const },
      { label: t('tickets'), value: '37', delta: `3 ${t('sinceY')}`, trend: 'down' as const, icon: 'mail' as const },
      { label: t('satisfaction'), value: `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(4.7)} / 5`, delta: '0,2', trend: 'up' as const, icon: 'star' as const },
    ],
    sales: [
      { name: t('thisYear'), color: 'var(--primary)', values: [42, 55, 48, 62, 70, 66, 78, 74, 85, 80, 92, 98] },
      { name: t('lastYear'), color: 'var(--accent-600)', values: [30, 38, 35, 44, 47, 50, 52, 58, 60, 63, 66, 72] },
    ],
    growth: [12, 18, 15, 24, 28, 26, 34, 39, 36, 44, 49, 55],
    plans: [
      { name: 'Business', value: 45, color: 'var(--primary)' }, { name: 'Pro', value: 25, color: 'var(--accent-600)' },
      { name: 'Free', value: 18, color: 'var(--extra1)' }, { name: 'Enterprise', value: 12, color: 'var(--secondary)' },
    ],
    total: n.format(1284),
  };
}
