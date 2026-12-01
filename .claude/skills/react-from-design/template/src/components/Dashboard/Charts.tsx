import './Dashboard.css';

/** Grouped bar chart. Colours are CSS variables, e.g. "var(--primary)". */
export function BarChart({ labels, series, label }: { labels: string[]; series: { name: string; color: string; values: number[] }[]; label: string }) {
  const W = 560, H = 220, P = 28, max = Math.max(100, ...series.flatMap((s) => s.values)), k = (H - 30) / max, bw = (W - P) / labels.length, gw = (bw - 8) / series.length;
  return (
    <figure className="m-0">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => <g key={f}><line x1={P} x2={W} y1={H - 20 - f * max * k} y2={H - 20 - f * max * k} stroke="var(--border)" /><text x={0} y={H - 16 - f * max * k}>{Math.round(f * max)}</text></g>)}
        {labels.map((l, i) => (
          <g key={l + i}>
            {series.map((s, j) => <rect key={s.name} x={P + i * bw + 4 + j * gw} y={H - 20 - s.values[i] * k} width={gw - 3} height={s.values[i] * k} rx={3} fill={s.color}><title>{`${s.name} ${l}: ${s.values[i]}`}</title></rect>)}
            <text x={P + i * bw + bw / 2 - 3} y={H - 4}>{l}</text>
          </g>
        ))}
      </svg>
      <figcaption className="legend">{series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</figcaption>
    </figure>
  );
}

export function LineChart({ values, color = 'var(--extra1)', label }: { values: number[]; color?: string; label: string }) {
  const W = 360, H = 180, max = Math.max(...values) * 1.1, pts = values.map((v, i) => [i * (W / (values.length - 1)), H - 10 - (v / max) * (H - 20)]);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' ');
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs><linearGradient id="lc-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${path} L${W} ${H} L0 ${H}Z`} fill="url(#lc-fill)" />
      <path d={path} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={3.5} fill="var(--surface)" stroke={color} strokeWidth={2} />)}
    </svg>
  );
}

export function DonutChart({ parts, center, sub, label }: { parts: { name: string; value: number; color: string }[]; center: string; sub: string; label: string }) {
  const r = 60, C = 2 * Math.PI * r, total = parts.reduce((a, p) => a + p.value, 0);
  let off = 0;
  return (
    <figure className="m-0 text-center">
      <svg className="chart" viewBox="0 0 180 180" style={{ maxWidth: 220, margin: 'auto' }} role="img" aria-label={label}>
        {parts.map((p) => { const len = (C * p.value) / total, el = <circle key={p.name} r={r} cx={90} cy={90} fill="none" stroke={p.color} strokeWidth={26} strokeDasharray={`${len} ${C}`} strokeDashoffset={-off} transform="rotate(-90 90 90)"><title>{`${p.name}: ${p.value}`}</title></circle>; off += len; return el; })}
        <text x={90} y={86} textAnchor="middle" style={{ fontSize: 24, fontWeight: 700, fill: 'var(--text)' }}>{center}</text>
        <text x={90} y={106} textAnchor="middle">{sub}</text>
      </svg>
      <figcaption className="legend" style={{ justifyContent: 'center' }}>{parts.map((p) => <span key={p.name}><i style={{ background: p.color }} />{p.name}</span>)}</figcaption>
    </figure>
  );
}
