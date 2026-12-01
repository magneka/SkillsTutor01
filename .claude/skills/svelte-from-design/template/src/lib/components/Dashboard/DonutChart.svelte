<script lang="ts">
  import './Dashboard.css';

  let { parts, center, sub, label }: { parts: { name: string; value: number; color: string }[]; center: string; sub: string; label: string } = $props();
  const r = 60, C = 2 * Math.PI * r;
  const arcs = $derived.by(() => {
    const total = parts.reduce((a, p) => a + p.value, 0);
    let off = 0;
    return parts.map((p) => { const len = (C * p.value) / total, a = { ...p, len, off }; off += len; return a; });
  });
</script>

<figure class="m-0 text-center">
  <svg class="chart" viewBox="0 0 180 180" style="max-width:220px;margin:auto" role="img" aria-label={label}>
    {#each arcs as p (p.name)}
      <circle {r} cx={90} cy={90} fill="none" stroke={p.color} stroke-width={26} stroke-dasharray="{p.len} {C}" stroke-dashoffset={-p.off} transform="rotate(-90 90 90)"><title>{`${p.name}: ${p.value}`}</title></circle>
    {/each}
    <text x={90} y={86} text-anchor="middle" style="font-size:24px;font-weight:700;fill:var(--text)">{center}</text>
    <text x={90} y={106} text-anchor="middle">{sub}</text>
  </svg>
  <figcaption class="legend" style="justify-content:center">{#each parts as p (p.name)}<span><i style:background={p.color}></i>{p.name}</span>{/each}</figcaption>
</figure>
