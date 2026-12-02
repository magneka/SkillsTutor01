<script setup lang="ts">
import Row from '../../components/Grid/Row.vue';
import Col from '../../components/Grid/Col.vue';
import SimpleTable from '../../components/Table/SimpleTable.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useGridPage } from './useGridPage';

const { t, tiers } = useGridPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <div class="grid-demo">
      <SimpleTable variant="table-sm" :caption="t('title')" :head="[t('tier'), t('min'), t('prefix'), t('container')]" :rows="tiers" />
      <Demo :title="t('spans')">
        <Row :g="2"><Col v-for="i in 12" :key="i" :xs="1"><div>1</div></Col></Row>
        <Row><Col v-for="i in 3" :key="i" :md="4"><div>md-4</div></Col></Row>
        <Row><Col v-for="i in 2" :key="i" :sm="6"><div>sm-6</div></Col></Row>
      </Demo>
      <Demo :title="t('responsive')">
        <Row><Col v-for="i in 4" :key="i" :xs="12" :md="6" :lg="3"><div>12 / md-6 / lg-3</div></Col></Row>
      </Demo>
      <Demo :title="t('auto')">
        <Row><Col><div>col</div></Col><Col><div>col</div></Col><Col xs="auto"><div>col-auto</div></Col><Col><div>col</div></Col></Row>
        <Row><Col :md="4"><div>md-4</div></Col><Col :md="4" :offset-md="4"><div>md-4 offset-md-4</div></Col></Row>
        <Row><Col :md="6" :offset-md="3"><div>md-6 offset-md-3</div></Col></Row>
        <Row><Col :md="8"><div>md-8<Row class="nested-demo mt-3 mb-0"><Col :xs="6"><div>6</div></Col><Col :xs="6"><div>6</div></Col></Row></div></Col><Col :md="4"><div>md-4</div></Col></Row>
      </Demo>
      <Demo :title="t('gutters')">
        <Row :g="0"><Col v-for="i in 3" :key="i" :xs="4"><div>g-0</div></Col></Row>
        <Row :g="3"><Col v-for="i in 3" :key="i" :xs="4"><div>g-3</div></Col></Row>
        <Row :gx="5" :gy="2"><Col v-for="i in 4" :key="i" :xs="6"><div>gx-5 gy-2</div></Col></Row>
      </Demo>
    </div>
  </PageShell>
</template>
