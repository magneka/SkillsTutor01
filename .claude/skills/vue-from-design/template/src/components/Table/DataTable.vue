<script setup lang="ts" generic="T extends { id: number | string }">
import { computed } from 'vue';
import { t } from '../../i18n/i18n';
import Icon from '../Icon/Icon.vue';
import Spinner from '../Spinner/Spinner.vue';
import Pagination from './Pagination.vue';
import './Table.css';

export interface Column<R> { key: keyof R & string; label: string; align?: 'left' | 'right'; format?: (row: R) => string; sortable?: boolean }

/**
 * Presentational table: search, filters, sortable headers, page-size select and pagination. No data logic inside.
 * Slots: `filters` (extra toolbar controls), `cell-<key>` ({ row }) for custom cells, else column.format or the raw value.
 */
const props = defineProps<{
  columns: Column<T>[];
  /** Rows of the current page — already filtered and sorted by the store. */
  rows: T[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
  pageSizes: number[];
  sort: { key: string; dir: 'asc' | 'desc' } | null;
  search: string;
  loading?: boolean;
  caption: string;
}>();
const emit = defineEmits<{ sort: [key: keyof T & string]; search: [term: string]; page: [page: number]; pageSize: [size: number] }>();
const range = computed(() => ({ from: props.total ? (props.page - 1) * props.pageSize + 1 : 0, to: Math.min(props.page * props.pageSize, props.total), total: props.total }));
const ariaSort = (key: string) => (props.sort?.key === key ? (props.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
const align = (c: Column<T>) => (c.align === 'right' ? { textAlign: 'right' as const } : undefined);
const cell = (c: Column<T>, r: T) => (c.format ? c.format(r) : String(r[c.key] ?? ''));
</script>

<template>
  <div class="table-card">
    <div class="table-toolbar">
      <input type="search" :value="search" :placeholder="t('table.search')" :aria-label="t('table.search')" @input="emit('search', ($event.target as HTMLInputElement).value)" />
      <slot name="filters" />
      <span class="badge badge-neutral" aria-live="polite">{{ t('table.rowsCount', { count: total }) }}</span>
    </div>
    <div class="table-wrap" :aria-busy="loading || undefined">
      <table class="table table-hover table-stack">
        <caption class="sr-only">{{ caption }}</caption>
        <thead>
          <tr>
            <th v-for="c in columns" :key="c.key" scope="col" :aria-sort="ariaSort(c.key)" :style="align(c)">
              <template v-if="c.sortable === false">{{ c.label }}</template>
              <button v-else type="button" class="sort-btn" :aria-label="t('table.sortBy', { col: c.label })" @click="emit('sort', c.key)">{{ c.label }}<Icon name="sort" /></button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td :colspan="columns.length" class="text-center"><Spinner :label="t('table.loading')" /> {{ t('table.loading') }}</td></tr>
          <template v-else-if="rows.length">
            <tr v-for="r in rows" :key="r.id">
              <td v-for="c in columns" :key="c.key" :data-label="c.label" :style="align(c)"><slot :name="`cell-${c.key}`" :row="r">{{ cell(c, r) }}</slot></td>
            </tr>
          </template>
          <tr v-else><td :colspan="columns.length" class="text-center text-muted">{{ t('table.noRows') }}</td></tr>
        </tbody>
      </table>
    </div>
    <div class="table-footer">
      <label>{{ t('table.rows') }}
        <select :value="pageSize" @change="emit('pageSize', Number(($event.target as HTMLSelectElement).value))"><option v-for="n in pageSizes" :key="n" :value="n">{{ n }}</option></select>
      </label>
      <span>{{ t('table.range', range) }}</span>
      <Pagination :page="page" :page-count="pageCount" @change="emit('page', $event)" />
    </div>
  </div>
</template>
