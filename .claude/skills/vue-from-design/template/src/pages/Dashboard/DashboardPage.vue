<script setup lang="ts">
import KpiCard from '../../components/Dashboard/KpiCard.vue';
import ProgressBar from '../../components/Dashboard/ProgressBar.vue';
import BarChart from '../../components/Dashboard/BarChart.vue';
import LineChart from '../../components/Dashboard/LineChart.vue';
import DonutChart from '../../components/Dashboard/DonutChart.vue';
import Panel from '../../components/Panels/Panel.vue';
import SimpleTable from '../../components/Table/SimpleTable.vue';
import Row from '../../components/Grid/Row.vue';
import Col from '../../components/Grid/Col.vue';
import PageShell from '../PageShell.vue';
import { useDashboardPage } from './useDashboardPage';

const { t, kpis, sales, months, growth, plans, total, recent, activity } = useDashboardPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <Row :g="4">
      <Col v-for="k in kpis" :key="k.label" :xs="12" :sm="6" :xl="3"><KpiCard v-bind="k" /></Col>
      <Col :xs="12" :lg="8"><Panel :title="t('sales')"><BarChart :label="t('sales')" :labels="months" :series="sales" /></Panel></Col>
      <Col :xs="12" :md="6" :lg="4"><Panel :title="t('plans')"><DonutChart :label="t('plans')" :center="total" :sub="t('usersShort')" :parts="plans" /></Panel></Col>
      <Col :xs="12" :md="6" :lg="4"><Panel :title="t('growth')"><LineChart :label="t('growth')" :values="growth" /></Panel></Col>
      <Col :xs="12" :lg="4">
        <Panel :title="t('goals')">
          <ProgressBar :label="t('g.sales')" :value="82" />
          <ProgressBar :label="t('g.customers')" :value="64" color="var(--accent-600)" />
          <ProgressBar :label="t('g.sla')" :value="95" color="var(--success)" />
        </Panel>
      </Col>
      <Col :xs="12" :lg="4">
        <Panel :title="t('activity')">
          <ul class="activity">
            <li v-for="[a, g, c] in activity" :key="a"><span class="dot" :style="{ background: c }" /><div>{{ t(a) }}<br /><small class="text-muted">{{ t(g) }}</small></div></li>
          </ul>
        </Panel>
      </Col>
      <Col :xs="12">
        <h3>{{ t('recent') }}</h3>
        <SimpleTable variant="table-hover table-stack" :caption="t('recent')" :head="[t('table:c.name', 'Name'), t('table:c.city', 'City'), t('table:c.department', 'Department')]"
          :rows="recent.map((r) => [r.name, r.city, r.department])" />
      </Col>
    </Row>
  </PageShell>
</template>
