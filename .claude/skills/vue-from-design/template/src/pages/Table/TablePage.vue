<script setup lang="ts">
import DataTable from '../../components/Table/DataTable.vue';
import SimpleTable from '../../components/Table/SimpleTable.vue';
import Button from '../../components/Buttons/Button.vue';
import Row from '../../components/Grid/Row.vue';
import Col from '../../components/Grid/Col.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useTablePage } from './useTablePage';

const { t, table, view, columns, head, sample, departments, pageSizes, load } = useTablePage();
const styles = [['default', ''], ['striped', 'table-striped table-hover'], ['bordered', 'table-bordered table-head-primary'], ['compact', 'table-sm table-head-dark']];
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <div class="demo-row mb-4">
      <Button icon="download" :loading="table.status === 'loading'" @click="load()">{{ t('reload') }}</Button>
      <Button appearance="outline" variant="danger" @click="load(true)">{{ t('fail') }}</Button>
    </div>
    <DataTable :columns="columns" :caption="t('caption')" :rows="view.rows" :total="view.total" :page="view.page" :page-count="view.pageCount"
      :page-size="table.pageSize" :page-sizes="pageSizes" :sort="table.sort" :search="table.search" :loading="table.status === 'loading'"
      @sort="table.toggleSort" @search="table.setSearch" @page="table.setPage" @page-size="table.setPageSize">
      <template #filters>
        <select :aria-label="t('department')" :value="table.department" @change="table.setDepartment(($event.target as HTMLSelectElement).value)">
          <option value="">{{ t('department') }}: {{ t('common:table.all') }}</option>
          <option v-for="d in departments" :key="d" :value="d">{{ d }}</option>
        </select>
      </template>
      <template #cell-active="{ row }">
        <span :class="['badge', row.active ? 'badge-success' : 'badge-neutral']">{{ row.active ? t('active') : t('inactive') }}</span>
      </template>
    </DataTable>
    <Demo :title="t('styles')">
      <Row :g="4">
        <Col v-for="[key, variant] in styles" :key="key" :xs="12" :lg="6">
          <h4>{{ t(`s.${key}`) }}</h4>
          <SimpleTable :variant="variant" :caption="t(`s.${key}`)" :head="head" :rows="sample">
            <template #cell="{ value, col }">
              <span v-if="col === 2" :class="['badge', value ? 'badge-success' : 'badge-neutral']">{{ value ? t('active') : t('inactive') }}</span>
              <template v-else>{{ value }}</template>
            </template>
          </SimpleTable>
        </Col>
      </Row>
    </Demo>
  </PageShell>
</template>
