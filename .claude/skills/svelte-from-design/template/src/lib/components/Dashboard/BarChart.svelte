<script lang="ts">
  import './Dashboard.css';

  /** Grouped bar chart. Colours are CSS variables, e.g. "var(--primary)". */
  let { labels, series, label }: { labels: string[]; series: { name: string; color: string; values: number[] }[]; label: string } = $props();
  const W = 560, H = 220, P = 28;
  const max = $derived(Math.max(100, ...series.flatMap((s) => s.values)));
  const k = $derived((H - 30) / max);
  const bw = $derived((W - P) / labels.length);
  const gw = $derived((bw - 8) / series.length);
</script>

<figure class="m-0">
  <svg class="chart" viewBox="0 0 {W} {H}" role="img" aria-label={label}>
    {#each [0, 0.25, 0.5, 0.75, 1] as f (f)}
      <g><line x1={P} x2={W} y1={H - 20 - f * max * k} y2={H - 20 - f * max * k} stroke="var(--border)" /><text x={0} y={H - 16 - f * max * k}>{Math.round(f * max)}</text></g>
    {/each}
    {#each labels as l, i (l + i)}
      <g>
        {#each series as s, j (s.name)}
          <rect x={P + i * bw + 4 + j * gw} y={H - 20 - s.values[i] * k} width={gw - 3} height={s.values[i] * k} rx={3} fill={s.color}><title>{`${s.name} ${l}: ${s.values[i]}`}</title></rect>
        {/each}
        <text x={P + i * bw + bw / 2 - 3} y={H - 4}>{l}</text>
      </g>
    {/each}
  </svg>
  <figcaption class="legend">{#each series as s (s.name)}<span><i style:background={s.color}></i>{s.name}</span>{/each}</figcaption>
</figure>
