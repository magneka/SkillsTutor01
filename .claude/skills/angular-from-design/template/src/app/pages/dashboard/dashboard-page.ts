import { Component, computed, inject } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { LanguageStore } from '../../store/language.store';
import { generateRows } from '../../store/demo-data';
import { KpiCard, type Kpi } from '../../components/dashboard/kpi-card';
import { ProgressBar } from '../../components/dashboard/progress-bar';
import { BarChart } from '../../components/dashboard/bar-chart';
import { LineChart } from '../../components/dashboard/line-chart';
import { DonutChart } from '../../components/dashboard/donut-chart';
import { Panel } from '../../components/panels/panel';
import { SimpleTable } from '../../components/table/simple-table';
import { GRID } from '../../components/grid/grid';
import { PageShell } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';
import tnb from '../table/nb.json';
import tnn from '../table/nn.json';
import ten from '../table/en.json';

@Component({
  selector: 'ds-dashboard-page',
  imports: [KpiCard, ProgressBar, BarChart, LineChart, DonutChart, Panel, SimpleTable, GRID, PageShell],
  templateUrl: './dashboard-page.html',
})
export class DashboardPage {
  /** Column labels are shared with the table page. */
  protected readonly tt = pageText('table', { nb: tnb, nn: tnn, en: ten });
  protected readonly t = pageText('dashboard', { nb, nn, en });
  readonly #language = inject(LanguageStore);
  protected readonly recent = generateRows(5, 7).map((r) => [r.name, r.city, r.department]);
  protected readonly growth = [12, 18, 15, 24, 28, 26, 34, 39, 36, 44, 49, 55];
  protected readonly plans = [
    { name: 'Business', value: 45, color: 'var(--primary)' }, { name: 'Pro', value: 25, color: 'var(--accent-600)' },
    { name: 'Free', value: 18, color: 'var(--extra1)' }, { name: 'Enterprise', value: 12, color: 'var(--secondary)' },
  ];
  protected readonly activity = [['act1', 'ago1', 'var(--primary)'], ['act2', 'ago2', 'var(--accent-600)'], ['act3', 'ago3', 'var(--extra1)']];
  // Everything that depends on the language is a computed signal.
  protected readonly months = computed(() => Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(this.#language.locale(), { month: 'narrow' }).format(new Date(2025, m, 1))));
  protected readonly total = computed(() => new Intl.NumberFormat(this.#language.locale()).format(1284));
  protected readonly kpis = computed<Kpi[]>(() => {
    const loc = this.#language.locale(), t = this.t;
    return [
      { label: t('revenue'), value: `kr ${new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 }).format(1240000)}`, delta: `12,4 % ${t('vsLast')}`, trend: 'up', icon: 'chart' },
      { label: t('users'), value: new Intl.NumberFormat(loc).format(1284), delta: '8,1 %', trend: 'up', icon: 'user' },
      { label: t('tickets'), value: '37', delta: `3 ${t('sinceY')}`, trend: 'down', icon: 'mail' },
      { label: t('satisfaction'), value: `${new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }).format(4.7)} / 5`, delta: '0,2', trend: 'up', icon: 'star' },
    ];
  });
  protected readonly sales = computed(() => [
    { name: this.t('thisYear'), color: 'var(--primary)', values: [42, 55, 48, 62, 70, 66, 78, 74, 85, 80, 92, 98] },
    { name: this.t('lastYear'), color: 'var(--accent-600)', values: [30, 38, 35, 44, 47, 50, 52, 58, 60, 63, 66, 72] },
  ]);
  protected readonly recentHead = computed(() => [this.tt('c.name'), this.tt('c.city'), this.tt('c.department')]);
}
