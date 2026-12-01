import { useEffect, useState } from 'react';
import { STEPS } from '../../theme/color';
import './Colors.css';

const readVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim().toUpperCase();

/** Live swatch of a token (reads the current CSS variable, so config edits show up). */
export function Swatch({ token, label }: { token: string; label: string }) {
  const [value, setValue] = useState('');
  useEffect(() => setValue(readVar(`--${token}`)), [token]);
  return (
    <div className="swatch">
      <div className="swatch-chip" style={{ background: `var(--${token})`, color: `var(--${token}-fg, inherit)` }}>Aa</div>
      <div className="swatch-meta"><b>{label}</b><code>--{token}</code><br /><code>{value}</code></div>
    </div>
  );
}

export function ScaleStrip({ name }: { name: string }) {
  return (
    <div className="scale-strip" role="img" aria-label={`${name} 50–900`}>
      {STEPS.map((s) => <span key={s} style={{ background: `var(--${name}-${s === 500 ? '500' : s})`, color: s < 500 ? `var(--${name}-900)` : '#fff' }}>{s}</span>)}
    </div>
  );
}

export function SurfaceSwatch({ className, label, kind, bg, fg }: { className: string; label: string; kind: string; bg: string; fg: string }) {
  return (
    <div className={`surface-swatch ${className}`}>
      <b>{label}</b>
      <span><code>.{className}</code> · {kind}<br /><code>{bg} / {fg}</code></span>
    </div>
  );
}
