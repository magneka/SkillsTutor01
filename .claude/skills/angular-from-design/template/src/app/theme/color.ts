// Colour math: same algorithm as the design-system build, so edited config colours give identical scales.
export interface RGB { r: number; g: number; b: number; a: number }

export function parse(c: string): RGB | null {
  const s = String(c).trim();
  let m = s.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map((x) => x + x).join('');
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = s.match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map((v) => (v.endsWith('%') ? parseFloat(v) * 2.55 : parseFloat(v)));
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] > 1 ? p[3] / 255 : p[3] };
  }
  return null;
}
const h2 = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
export const toHex = ({ r, g, b }: { r: number; g: number; b: number }) => ('#' + h2(r) + h2(g) + h2(b)).toUpperCase();
export const hex = (c: string) => { const p = parse(c); return p ? toHex(p) : c; };

export function mix(a: string, b: string, t: number): string {
  const x = parse(a), y = parse(b);
  if (!x || !y) return a;
  return toHex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t });
}
export function lum(c: string): number {
  const p = parse(c); if (!p) return 0;
  const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(p.r) + 0.7152 * f(p.g) + 0.0722 * f(p.b);
}
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const isDark = (c: string) => lum(c) < 0.18;
export const onColor = (bg: string, dark = '#111111', light = '#FFFFFF') => (contrast(bg, light) >= contrast(bg, dark) ? light : dark);

export function ensureContrast(fg: string, bg: string, min = 4.5): string {
  if (contrast(fg, bg) >= min) return hex(fg);
  const target = isDark(bg) ? '#FFFFFF' : '#000000';
  for (let t = 0.05; t <= 1; t += 0.05) { const c = mix(fg, target, t); if (contrast(c, bg) >= min) return c; }
  return target;
}

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
const MIX: Record<number, [string, number]> = { 50: ['#fff', 0.92], 100: ['#fff', 0.84], 200: ['#fff', 0.68], 300: ['#fff', 0.48], 400: ['#fff', 0.24], 600: ['#000', 0.14], 700: ['#000', 0.3], 800: ['#000', 0.46], 900: ['#000', 0.62] };
export function scale(c: string): Record<number, string> {
  const out: Record<number, string> = { 500: hex(c) };
  for (const [k, [to, t]] of Object.entries(MIX)) out[+k] = mix(c, to, t);
  return out;
}
