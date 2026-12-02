<script setup lang="ts">
import { computed, useId } from 'vue';
import './Dashboard.css';

const props = withDefaults(defineProps<{ values: number[]; color?: string; label: string }>(), { color: 'var(--extra1)' });
const W = 360, H = 180;
const fillId = `lc-fill-${useId()}`;
const pts = computed(() => { const max = Math.max(...props.values) * 1.1; return props.values.map((v, i) => [i * (W / (props.values.length - 1)), H - 10 - (v / max) * (H - 20)]); });
const path = computed(() => pts.value.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' '));
</script>

<template>
  <svg class="chart" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="label">
    <defs><linearGradient :id="fillId" x1="0" x2="0" y1="0" y2="1"><stop offset="0" :stop-color="color" stop-opacity=".35" /><stop offset="1" :stop-color="color" stop-opacity="0" /></linearGradient></defs>
    <path :d="`${path} L${W} ${H} L0 ${H}Z`" :fill="`url(#${fillId})`" />
    <path :d="path" fill="none" :stroke="color" stroke-width="3" stroke-linejoin="round" />
    <circle v-for="(p, i) in pts" :key="i" :cx="p[0]" :cy="p[1]" r="3.5" fill="var(--surface)" :stroke="color" stroke-width="2" />
  </svg>
</template>
