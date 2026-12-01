import { pageText } from '../../lib/i18n/i18n.svelte';
import { language } from '../../lib/stores/language.svelte';
import { generateRows } from '../../lib/stores/demoData';
import type { KpiCardProps } from '../../lib/components/Dashboard/KpiCard.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';
import tnb from '../Table/nb.json';
import tnn from '../Table/nn.json';
import ten from '../Table/en.json';

export function createDashboardPage() {
  pageText('table', { nb: tnb, nn: tnn, en: ten }); // column labels shared with the table page
  const t = pageText('dashboard', { nb, nn, en });
  const recent = generateRows(5, 7);
  // Getters: everything that depends on the language is recomputed when it changes.
  return {
    t, recent,
    growth: [12, 18, 15, 24, 28, 26, 34, 39, 36, 44, 49, 55],
    get months() { return Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(language.locale, { month: 'narrow' }).format(new Date(2025, m, 1))); },
    get total() { return new Intl.NumberFormat(language.locale).format(1284); },
    get kpis(): KpiCardProps[] {
      const loc = language.locale;
      return [
        { label: t('revenue'), value: `kr ${new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 }).format(1240000)}`, delta: `12,4 % ${t('vsLast')}`, trend: 'up', icon: 'chart' },
        { label: t('users'), value: new Intl.NumberFormat(loc).format(1284), delta: '8,1 %', trend: 'up', icon: 'user' },
        { label: t('tickets'), value: '37', delta: `3 ${t('sinceY')}`, trend: 'down', icon: 'mail' },
        { label: t('satisfaction'), value: `${new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }).format(4.7)} / 5`, delta: '0,2', trend: 'up', icon: 'star' },
      ];
    },
    get sales() {
      return [
        { name: t('thisYear'), color: 'var(--primary)', values: [42, 55, 48, 62, 70, 66, 78, 74, 85, 80, 92, 98] },
        { name: t('lastYear'), color: 'var(--accent-600)', values: [30, 38, 35, 44, 47, 50, 52, 58, 60, 63, 66, 72] },
      ];
    },
    plans: [
      { name: 'Business', value: 45, color: 'var(--primary)' }, { name: 'Pro', value: 25, color: 'var(--accent-600)' },
      { name: 'Free', value: 18, color: 'var(--extra1)' }, { name: 'Enterprise', value: 12, color: 'var(--secondary)' },
    ],
    activity: [['act1', 'ago1', 'var(--primary)'], ['act2', 'ago2', 'var(--accent-600)'], ['act3', 'ago3', 'var(--extra1)']],
  };
}
