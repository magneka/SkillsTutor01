<script setup lang="ts">
import './Table.css';

/**
 * `variant`: any of table-striped table-hover table-bordered table-sm table-head-primary table-head-dark.
 * Custom cells: <template #cell="{ value, row, col }">…</template> (col = column index).
 */
withDefaults(defineProps<{ variant?: string; caption: string; head: string[]; rows: unknown[][] }>(), { variant: '' });
</script>

<template>
  <div class="table-wrap">
    <table :class="`table ${variant}`.trim()">
      <caption class="sr-only">{{ caption }}</caption>
      <thead><tr><th v-for="h in head" :key="h" scope="col">{{ h }}</th></tr></thead>
      <tbody>
        <tr v-for="(r, i) in rows" :key="i">
          <td v-for="(c, j) in r" :key="j" :data-label="head[j]"><slot name="cell" :value="c" :row="r" :col="j">{{ c }}</slot></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
