<script lang="ts">
  import KpiCard from '../../lib/components/Dashboard/KpiCard.svelte';
  import ProgressBar from '../../lib/components/Dashboard/ProgressBar.svelte';
  import BarChart from '../../lib/components/Dashboard/BarChart.svelte';
  import LineChart from '../../lib/components/Dashboard/LineChart.svelte';
  import DonutChart from '../../lib/components/Dashboard/DonutChart.svelte';
  import Panel from '../../lib/components/Panels/Panel.svelte';
  import SimpleTable from '../../lib/components/Table/SimpleTable.svelte';
  import Row from '../../lib/components/Grid/Row.svelte';
  import Col from '../../lib/components/Grid/Col.svelte';
  import PageShell from '../PageShell.svelte';
  import { createDashboardPage } from './dashboard';

  const page = createDashboardPage();
  const t = page.t;
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <Row g={4}>
    {#each page.kpis as k (k.icon)}<Col xs={12} sm={6} xl={3}><KpiCard {...k} /></Col>{/each}
    <Col xs={12} lg={8}><Panel title={t('sales')}><BarChart label={t('sales')} labels={page.months} series={page.sales} /></Panel></Col>
    <Col xs={12} md={6} lg={4}><Panel title={t('plans')}><DonutChart label={t('plans')} center={page.total} sub={t('usersShort')} parts={page.plans} /></Panel></Col>
    <Col xs={12} md={6} lg={4}><Panel title={t('growth')}><LineChart label={t('growth')} values={page.growth} /></Panel></Col>
    <Col xs={12} lg={4}><Panel title={t('goals')}>
      <ProgressBar label={t('g.sales')} value={82} />
      <ProgressBar label={t('g.customers')} value={64} color="var(--accent-600)" />
      <ProgressBar label={t('g.sla')} value={95} color="var(--success)" />
    </Panel></Col>
    <Col xs={12} lg={4}><Panel title={t('activity')}>
      <ul class="activity">
        {#each page.activity as [a, g, c] (a)}<li><span class="dot" style:background={c}></span><div>{t(a)}<br /><small class="text-muted">{t(g)}</small></div></li>{/each}
      </ul>
    </Panel></Col>
    <Col xs={12}><h3>{t('recent')}</h3><SimpleTable variant="table-hover table-stack" caption={t('recent')} head={[t('table:c.name', 'Name'), t('table:c.city', 'City'), t('table:c.department', 'Department')]}
      rows={page.recent.map((r) => [r.name, r.city, r.department])} /></Col>
  </Row>
</PageShell>
