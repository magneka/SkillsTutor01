<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../../i18n/i18n';
import { pageList } from './pageList';
import './Table.css';

const props = defineProps<{ page: number; pageCount: number }>();
const emit = defineEmits<{ change: [page: number] }>();
const pages = computed(() => pageList(props.page, props.pageCount));
</script>

<template>
  <ul class="pagination" :aria-label="t('table.pagination')">
    <li><button type="button" :disabled="page <= 1" :aria-label="t('actions.previous')" @click="emit('change', page - 1)">‹</button></li>
    <li v-for="(p, i) in pages" :key="`${p}-${i}`">
      <span v-if="p === '…'" class="pagination-gap" aria-hidden="true">…</span>
      <button v-else type="button" :aria-current="p === page ? 'page' : undefined" :aria-label="t('table.page', { n: p })" @click="emit('change', p)">{{ p }}</button>
    </li>
    <li><button type="button" :disabled="page >= pageCount" :aria-label="t('actions.next')" @click="emit('change', page + 1)">›</button></li>
  </ul>
</template>
