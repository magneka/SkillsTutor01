import { Component } from '@angular/core';
import { KpiCard } from './kpi-card';
import { ProgressBar } from './progress-bar';
import { BarChart } from './bar-chart';
import { LineChart } from './line-chart';
import { DonutChart } from './donut-chart';
import { setup } from '../../testing/setup';

@Component({
  imports: [KpiCard, ProgressBar, BarChart, LineChart, DonutChart],
  template: `
    <ds-kpi-card [kpi]="{ label: 'Users', value: '1 284', delta: '8 %', trend: 'down', icon: 'user' }" />
    <ds-progress-bar label="Goal" [value]="72" color="var(--success)" />
    <ds-bar-chart label="Sales" [labels]="['J', 'F']" [series]="[{ name: 'A', color: 'red', values: [10, 20] }, { name: 'B', color: 'blue', values: [5, 8] }]" />
    <ds-line-chart label="Growth" [values]="[1, 3, 2]" />
    <ds-donut-chart label="Plans" center="100" sub="users" [parts]="[{ name: 'Pro', value: 1, color: 'red' }, { name: 'Free', value: 3, color: 'blue' }]" />`,
})
class Host {}

describe('Dashboard', () => {
  it('renders a KPI with trend', async () => {
    const { $ } = await setup(Host);
    expect($('.kpi-label').textContent).toContain('Users');
    expect($('.kpi-value').textContent).toBe('1 284');
    expect($('.kpi-delta').classList).toContain('down');
    expect($('.kpi-delta').textContent).toContain('▼');
  });
  it('renders accessible charts and progress', async () => {
    const { $, $$ } = await setup(Host);
    expect($('[role=progressbar]').getAttribute('aria-valuenow')).toBe('72');
    expect($<HTMLElement>('.progress span').style.width).toBe('72%');
    expect($$('svg.chart').map((s) => s.getAttribute('aria-label'))).toEqual(['Sales', 'Growth', 'Plans']);
    expect($$('ds-bar-chart rect').length).toBe(4);
    expect($$('ds-line-chart circle').length).toBe(3);
    expect($$('ds-donut-chart circle').length).toBe(2);
    expect($('ds-bar-chart .legend').textContent).toContain('A');
  });
});
