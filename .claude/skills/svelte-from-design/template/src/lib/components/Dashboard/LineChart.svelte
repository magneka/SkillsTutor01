<script lang="ts">
  import './Dashboard.css';

  let { values, color = 'var(--extra1)', label }: { values: number[]; color?: string; label: string } = $props();
  const W = 360, H = 180;
  const uid = $props.id();
  const gid = `lc-fill-${uid}`;
  const pts = $derived.by(() => { const max = Math.max(...values) * 1.1; return values.map((v, i) => [i * (W / (values.length - 1)), H - 10 - (v / max) * (H - 20)]); });
  const path = $derived(pts.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' '));
</script>

<svg class="chart" viewBox="0 0 {W} {H}" role="img" aria-label={label}>
  <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color={color} stop-opacity=".35" /><stop offset="1" stop-color={color} stop-opacity="0" /></linearGradient></defs>
  <path d="{path} L{W} {H} L0 {H}Z" fill="url(#{gid})" />
  <path d={path} fill="none" stroke={color} stroke-width={3} stroke-linejoin="round" />
  {#each pts as p, i (i)}<circle cx={p[0]} cy={p[1]} r={3.5} fill="var(--surface)" stroke={color} stroke-width={2} />{/each}
</svg>
