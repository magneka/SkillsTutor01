import { KpiCard, ProgressBar } from '../../components/Dashboard/KpiCard';
import { BarChart, DonutChart, LineChart } from '../../components/Dashboard/Charts';
import { Panel } from '../../components/Panels/Panel';
import { SimpleTable } from '../../components/Table/SimpleTable';
import { Row, Col } from '../../components/Grid/Grid';
import { PageShell } from '../Section';
import { useDashboardPage } from './useDashboardPage';

export default function DashboardPage() {
  const { t, kpis, sales, months, growth, plans, total, recent } = useDashboardPage();
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <Row g={4}>
        {kpis.map((k) => <Col key={k.label} xs={12} sm={6} xl={3}><KpiCard {...k} /></Col>)}
        <Col xs={12} lg={8}><Panel title={t('sales')}><BarChart label={t('sales')} labels={months} series={sales} /></Panel></Col>
        <Col xs={12} md={6} lg={4}><Panel title={t('plans')}><DonutChart label={t('plans')} center={total} sub={t('usersShort')} parts={plans} /></Panel></Col>
        <Col xs={12} md={6} lg={4}><Panel title={t('growth')}><LineChart label={t('growth')} values={growth} /></Panel></Col>
        <Col xs={12} lg={4}><Panel title={t('goals')}>
          <ProgressBar label={t('g.sales')} value={82} />
          <ProgressBar label={t('g.customers')} value={64} color="var(--accent-600)" />
          <ProgressBar label={t('g.sla')} value={95} color="var(--success)" />
        </Panel></Col>
        <Col xs={12} lg={4}><Panel title={t('activity')}>
          <ul className="activity">
            {[['act1', 'ago1', 'var(--primary)'], ['act2', 'ago2', 'var(--accent-600)'], ['act3', 'ago3', 'var(--extra1)']].map(([a, g, c]) => (
              <li key={a}><span className="dot" style={{ background: c }} /><div>{t(a)}<br /><small className="text-muted">{t(g)}</small></div></li>
            ))}
          </ul>
        </Panel></Col>
        <Col xs={12}><h3>{t('recent')}</h3><SimpleTable variant="table-hover table-stack" caption={t('recent')} head={[t('table:c.name', 'Name'), t('table:c.city', 'City'), t('table:c.department', 'Department')]}
          rows={recent.map((r) => [r.name, r.city, r.department])} /></Col>
      </Row>
    </PageShell>
  );
}
