import { render, screen } from '@testing-library/vue';
import { h } from 'vue';
import KpiCard from './KpiCard.vue';
import ProgressBar from './ProgressBar.vue';
import BarChart from './BarChart.vue';
import LineChart from './LineChart.vue';
import DonutChart from './DonutChart.vue';

describe('dashboard components', () => {
  it('renders a KPI with trend', () => {
    render(KpiCard, { props: { label: 'Revenue', value: '1,2 M', delta: '12 %', trend: 'down', icon: 'chart' } });
    expect(screen.getByText('1,2 M')).toHaveClass('kpi-value');
    expect(screen.getByText(/12 %/)).toHaveClass('kpi-delta', 'down');
  });
  it('renders accessible charts and progress', () => {
    render({ render: () => [
      h(BarChart, { label: 'Bars', labels: ['J', 'F'], series: [{ name: 'A', color: 'red', values: [10, 20] }] }),
      h(LineChart, { label: 'Line', values: [1, 3, 2] }),
      h(DonutChart, { label: 'Donut', center: '10', sub: 'users', parts: [{ name: 'x', value: 1, color: 'red' }, { name: 'y', value: 3, color: 'blue' }] }),
      h(ProgressBar, { label: 'Goal', value: 40 }),
    ] });
    expect(screen.getByRole('img', { name: 'Bars' }).querySelectorAll('rect')).toHaveLength(2);
    expect(screen.getByRole('img', { name: 'Donut' }).querySelectorAll('circle')).toHaveLength(2);
    expect(screen.getByRole('progressbar', { name: 'Goal' })).toHaveAttribute('aria-valuenow', '40');
  });
});
