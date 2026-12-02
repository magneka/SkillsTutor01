<script setup lang="ts">
import { computed } from 'vue';
import './Dashboard.css';

/** Grouped bar chart. Colours are CSS variables, e.g. "var(--primary)". */
const props = defineProps<{ labels: string[]; series: { name: string; color: string; values: number[] }[]; label: string }>();
const W = 560, H = 220, P = 28;
const g = computed(() => {
  const max = Math.max(100, ...props.series.flatMap((s) => s.values)), k = (H - 30) / max, bw = (W - P) / props.labels.length, gw = (bw - 8) / props.series.length;
  return { max, k, bw, gw };
});
</script>

<template>
  <figure class="m-0">
    <svg class="chart" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="label">
      <g v-for="f in [0, 0.25, 0.5, 0.75, 1]" :key="f">
        <line :x1="P" :x2="W" :y1="H - 20 - f * g.max * g.k" :y2="H - 20 - f * g.max * g.k" stroke="var(--border)" />
        <text :x="0" :y="H - 16 - f * g.max * g.k">{{ Math.round(f * g.max) }}</text>
      </g>
      <g v-for="(l, i) in labels" :key="l + i">
        <rect v-for="(s, j) in series" :key="s.name" :x="P + i * g.bw + 4 + j * g.gw" :y="H - 20 - s.values[i] * g.k" :width="g.gw - 3" :height="s.values[i] * g.k" rx="3" :fill="s.color">
          <title>{{ `${s.name} ${l}: ${s.values[i]}` }}</title>
        </rect>
        <text :x="P + i * g.bw + g.bw / 2 - 3" :y="H - 4">{{ l }}</text>
      </g>
    </svg>
    <figcaption class="legend"><span v-for="s in series" :key="s.name"><i :style="{ background: s.color }" />{{ s.name }}</span></figcaption>
  </figure>
</template>
