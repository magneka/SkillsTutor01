import { config as defaultConfig, type DesignConfig, type ColorName } from './config';
import { scale, onColor, ensureContrast, mix, isDark, STEPS } from './color';

const FAMILIES: ColorName[] = ['primary', 'secondary', 'accent', 'extra1', 'extra2', 'success', 'warning', 'danger', 'info'];

const stack = (f: string | null, kind: 'sans' | 'mono') => {
  const fall = kind === 'mono' ? "ui-monospace, 'Cascadia Code', Consolas, monospace"
    : /serif|slab|garamond|playfair|merriweather|lora|bitter|georgia/i.test(f || '') && !/sans/i.test(f || '') ? 'Georgia, serif' : "system-ui, -apple-system, 'Segoe UI', sans-serif";
  return f ? `'${f.replace(/'/g, '')}', ${fall}` : fall;
};

/** Google Fonts URL for the configured families (weights from the design system when known). */
export function fontsUrl(c: DesignConfig = defaultConfig): string {
  const fams = [...new Set([c.fonts.body, c.fonts.heading, c.fonts.nav, c.fonts.accent, c.fonts.mono].filter(Boolean) as string[])];
  return 'https://fonts.googleapis.com/css?family=' + fams.map((f) => {
    const w = c.fonts.weights[f]?.length ? c.fonts.weights[f] : [300, 400, 500, 600, 700];
    return encodeURIComponent(f).replace(/%20/g, '+') + ':' + [...w, ...w.map((x) => `${x}i`)].join(',');
  }).join('|') + '&display=swap';
}

/** Computes every CSS variable from the config: raw design-system vars first, then scales from the base colours. */
export function themeVars(c: DesignConfig = defaultConfig): Record<string, string> {
  const v: Record<string, string> = { ...c.vars };
  const C = c.colors;
  for (const n of FAMILIES) {
    const sc = scale(C[n]);
    v[`--${n}`] = sc[500];
    for (const k of STEPS) if (k !== 500) v[`--${n}-${k}`] = sc[k];
    v[`--${n}-fg`] = onColor(sc[500], isDark(C.text) ? C.text : '#111111');
    v[`--${n}-700`] = ensureContrast(sc[700], sc[50], 4.5);
  }
  Object.assign(v, {
    '--bg': C.bg, '--surface': C.surface, '--surface-2': mix(C.surface, C.text, 0.04), '--text': C.text,
    '--muted': ensureContrast(C.muted, C.surface, 4.5), '--border': C.border,
    '--link': ensureContrast(C.primary, C.bg, 4.5), '--link-hover': ensureContrast(scale(C.primary)[700], C.bg, 4.5),
    '--primary-text': ensureContrast(C.primary, C.surface, 4.5), '--focus': ensureContrast(C.primary, C.bg, 3), '--focus-ring': mix(C.primary, C.bg, 0.75),
    '--font-body': stack(c.fonts.body, 'sans'), '--font-heading': stack(c.fonts.heading, 'sans'), '--font-nav': stack(c.fonts.nav, 'sans'),
    '--font-mono': stack(c.fonts.mono, 'mono'), '--font-accent': stack(c.fonts.accent || c.fonts.heading, 'sans'),
    '--body-weight': String(c.fonts.bodyWeight), '--heading-weight': String(c.fonts.headingWeight),
    '--radius': `min(${c.shape.radius}, 20px)`, '--radius-sm': `calc(min(${c.shape.radius}, 20px) * .5)`, '--radius-lg': `min(${c.shape.radiusLg}, 28px)`,
    '--btn-radius': c.shape.btnRadius, '--input-radius': c.shape.inputRadius,
  });
  return v;
}

export function applyTheme(c: DesignConfig = defaultConfig, doc: Document = document): void {
  const root = doc.documentElement;
  for (const [k, val] of Object.entries(themeVars(c))) root.style.setProperty(k, val);
  doc.body.dataset.indicator = c.header.indicator;
  let link = doc.getElementById('ds-fonts') as HTMLLinkElement | null;
  if (!link) { link = doc.createElement('link'); link.id = 'ds-fonts'; link.rel = 'stylesheet'; doc.head.appendChild(link); }
  link.href = fontsUrl(c);
  doc.title = `${c.brand.name} Design System`;
}
