<script setup lang="ts">
import { computed } from 'vue';
import './Dashboard.css';

const props = defineProps<{ parts: { name: string; value: number; color: string }[]; center: string; sub: string; label: string }>();
const r = 60, C = 2 * Math.PI * r;
const arcs = computed(() => {
  const total = props.parts.reduce((a, p) => a + p.value, 0);
  let off = 0;
  return props.parts.map((p) => { const len = (C * p.value) / total, arc = { ...p, len, off }; off += len; return arc; });
});
</script>

<template>
  <figure class="m-0 text-center">
    <svg class="chart" viewBox="0 0 180 180" style="max-width: 220px; margin: auto" role="img" :aria-label="label">
      <circle v-for="p in arcs" :key="p.name" :r="r" cx="90" cy="90" fill="none" :stroke="p.color" stroke-width="26" :stroke-dasharray="`${p.len} ${C}`" :stroke-dashoffset="-p.off" transform="rotate(-90 90 90)">
        <title>{{ `${p.name}: ${p.value}` }}</title>
      </circle>
      <text x="90" y="86" text-anchor="middle" style="font-size: 24px; font-weight: 700; fill: var(--text)">{{ center }}</text>
      <text x="90" y="106" text-anchor="middle">{{ sub }}</text>
    </svg>
    <figcaption class="legend" style="justify-content: center"><span v-for="p in parts" :key="p.name"><i :style="{ background: p.color }" />{{ p.name }}</span></figcaption>
  </figure>
</template>
