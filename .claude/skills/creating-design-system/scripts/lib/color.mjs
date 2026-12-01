// Colour math: parsing, mixing, WCAG contrast, scales. No dependencies.
export function parse(c) {
  if (!c) return null;
  c = String(c).trim();
  let m = c.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map(x => x + x).join('');
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = c.match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(v => (v.endsWith('%') ? parseFloat(v) * 2.55 : parseFloat(v)));
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] > 1 ? p[3] / 255 : p[3] };
  }
  return null;
}
const h2 = v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
export const toHex = ({ r, g, b }) => ('#' + h2(r) + h2(g) + h2(b)).toUpperCase();
export const hex = c => { const p = parse(c); return p && p.a >= 0.5 ? toHex(p) : null; };

export function mix(a, b, t) { // t = share of b
  const x = parse(a), y = parse(b);
  return toHex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t });
}
export function lum(c) {
  const { r, g, b } = parse(c);
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
export function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
export function hsl(c) {
  let { r, g, b } = parse(c); r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
export const isChromatic = c => { const { s, l } = hsl(c); return s > 0.18 && l > 0.12 && l < 0.94; };
export const isDark = c => lum(c) < 0.18;
export const hueDist = (a, b) => { const d = Math.abs(hsl(a).h - hsl(b).h); return Math.min(d, 360 - d); };

// Text colour (light or dark) that reads best on bg.
export function onColor(bg, dark = '#111111', light = '#FFFFFF') {
  return contrast(bg, light) >= contrast(bg, dark) ? light : dark;
}
// Darken/lighten fg toward black/white until it reaches `min` contrast against bg.
export function ensureContrast(fg, bg, min = 4.5) {
  if (contrast(fg, bg) >= min) return hex(fg);
  const target = isDark(bg) ? '#FFFFFF' : '#000000';
  for (let t = 0.05; t <= 1; t += 0.05) { const c = mix(fg, target, t); if (contrast(c, bg) >= min) return c; }
  return target;
}
const STEPS = { 50: ['#fff', 0.92], 100: ['#fff', 0.84], 200: ['#fff', 0.68], 300: ['#fff', 0.48], 400: ['#fff', 0.24], 600: ['#000', 0.14], 700: ['#000', 0.3], 800: ['#000', 0.46], 900: ['#000', 0.62] };
export function scale(c) {
  const out = { 500: hex(c) };
  for (const [k, [to, t]] of Object.entries(STEPS)) out[k] = mix(c, to, t);
  return out;
}
