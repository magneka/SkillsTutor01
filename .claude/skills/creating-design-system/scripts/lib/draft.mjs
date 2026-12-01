// Turns extracted page evidence into a draft tokens.json. Claude reviews and corrects the draft.
import { hex, isChromatic, isDark, hueDist, contrast, mix, hsl, onColor } from './color.mjs';

const rad = v => { const n = parseFloat(v); return v && !String(v).includes('%') && n > 0 ? Math.min(Math.round(n), 20) + 'px' : undefined; };
const px = v => (v ? Math.round(parseFloat(v)) + 'px' : undefined);
const pickColor = (list, pred) => list.find(c => c && pred(c));

export function draft(d, gfonts) {
  const src = {};
  const bg = d.body?.bg || d.body?.effBg || '#FFFFFF';
  // body text: must read on the page background (a sampled <p> may sit in a dark banner)
  const readable = c => c && contrast(c, bg) >= 4.5;
  const text = [d.p?.color, d.body?.color, ...d.colors.filter(c => /text/.test(c.roles)).map(c => c.hex)].find(readable) || onColor(bg);
  const chroma = d.colors.map(c => c.hex).filter(isChromatic);

  // primary: score chromatic, non-pale colours by where they are used (buttons > headings > links > text)
  const score = {}, why = {};
  const BROWSER = ['#0000EE', '#551A8B', '#0000FF', '#0066CC', '#FF00FF', '#00FFFF', '#FF0000', '#00FF00'];
  const bump = (c, n, w) => { c = hex(c); if (!c || BROWSER.includes(c) || !isChromatic(c) || hsl(c).l > 0.78) return; score[c] = (score[c] || 0) + n; (why[c] ||= new Set()).add(w); };
  bump(d.meta?.themeColor, 15, 'meta theme-color');
  (d.logo?.colors || []).forEach((c, i) => bump(c, 12 - i * 3, 'logo'));
  Object.entries(d.vars || {}).forEach(([k, v]) => /(primary|brand|main)(-?(500|600|base|default))?$/i.test(k) && bump(v, 12, `css var ${k}`));
  d.buttons.forEach(b => bump(b.bg, 10, 'button bg'));
  (d.links || []).forEach(([c, n]) => bump(c, n * 3, 'links'));
  [d.h1, d.h2, d.h3].forEach((h, i) => bump(h?.color, 6, 'h' + (i + 1)));
  d.colors.forEach(c => /text|icon/.test(c.roles) && bump(c.hex, c.w * 0.5, 'text/icons'));
  const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0]?.[0];
  let primary = best || chroma[0] || '#2F5BEA';
  src.primary = best ? `computed: ${[...why[best]].join(' + ')}` : chroma[0] ? 'computed: most frequent brand colour' : 'invented (no brand colour found)';

  // secondary: dark structural colour (header/footer bg if dark, else heading/text colour)
  const darkCands = [[d.header?.bg, 'header background'], [d.footer?.bg, 'footer background'], [d.h1?.color, 'h1 colour'], [text, 'body text']];
  let [secondary, sWhy] = darkCands.find(([c]) => c && isDark(c) && c !== primary) || [mix(primary, '#000', 0.6), null];
  src.secondary = sWhy ? `computed: ${sWhy}` : 'derived: shade of primary';

  // accent: next chromatic colour with a distinct hue
  const accentOk = c => c && !BROWSER.includes(c) && isChromatic(c) && hsl(c).s > 0.3 && hsl(c).l > 0.2 && hsl(c).l < 0.85 && hueDist(c, primary) > 25 && c !== secondary;
  let accent = (d.logo?.colors || []).map(hex).find(accentOk) || Object.entries(d.vars || {}).filter(([k]) => /accent|secondary|highlight/i.test(k)).map(([, v]) => hex(v)).find(accentOk) || pickColor(chroma, accentOk);
  src.accent = accent ? 'computed: frequent brand colour with distinct hue' : 'derived: complementary hue';
  if (!accent) { const { h } = hsl(primary); accent = hslHex((h + 150) % 360, 0.65, 0.5); }
  const extras = chroma.filter(c => !BROWSER.includes(c) && ![primary, secondary, accent].includes(c) && hueDist(c, primary) > 15 && hueDist(c, accent) > 15).slice(0, 2);

  const h = d.header || {}, nl = d.nav?.link || {}, hv = d.hover?.navLink?.self || {}, hli = d.hover?.navLink?.li || {};
  const dd = d.hover?.navDropdown?.dropdown || d.nav?.dropdownHidden || {}, ddl = d.hover?.navDropdown?.dropdownLink || {};
  const headerBg = h.bg || h.effBg || bg;
  const hoverBg = hv.bg && hv.bg !== (nl.bg || null) ? hv.bg : hli.bg && hli.bg !== (d.nav?.li?.bg || null) ? hli.bg : null;
  const hoverFg = hv.color && hv.color !== nl.color ? hv.color : null;
  const active = d.nav?.active || {};
  const pseudo = hv.indicator || active.indicator;
  const indicator = pseudo || hv.borderBottom || active.borderBottom ? 'bar' : (hv.deco || active.deco) ? 'underline' : hoverBg && (hv.radius || nl.radius) ? 'pill' : hoverBg ? 'box' : 'underline';
  const borderColor = s => s?.split(' ').pop();
  const btn = d.buttons.find(b => b.bg === primary) || d.buttons[0] || {};

  const fam = n => n && !/^(system-ui|-apple-system|ui-sans-serif|sans-serif|serif|arial|helvetica|inherit)$/i.test(n) ? n : null;
  const body = fam(d.p?.font || d.body?.font) || 'Inter';
  const heading = fam(d.h1?.font || d.h2?.font) || body;
  const navFont = fam(nl.font) || body;
  const gf = n => gfonts[n]?.ok ? n : gfonts[n]?.suggest || n;

  return {
    name: siteName(d),
    slug: new URL(d.url).hostname.replace(/^www\./, '').split('.')[0],
    source: d.url,
    tagline: 'Tokens, a 12-column grid and accessible components, each with a live example.',
    logo: null, logoFooter: null,
    fonts: {
      body: gf(body), heading: gf(heading), nav: gf(navFont), mono: 'JetBrains Mono', accent: null,
      bodyWeight: +d.p?.weight || 400, headingWeight: +d.h1?.weight || 700, headingTransform: d.h1?.tt || 'none', headingTracking: d.h1?.ls || '0',
      note: [body, heading].filter((n, i, a) => a.indexOf(n) === i).map(n => gfonts[n]?.ok ? `${n}: site font (Google Fonts)` : `${n}: site font not on Google Fonts, substituted with ${gf(n)}`).join('; '),
    },
    colors: {
      primary, secondary, accent, extra1: extras[0] || mix(primary, accent, 0.5), extra2: extras[1] || mix(secondary, accent, 0.4),
      bg, surface: isDark(bg) ? mix(bg, '#fff', 0.06) : '#FFFFFF', text, muted: mix(text, bg, 0.38), border: mix(text, bg, 0.82),
      hero: heroBg(d, bg), heroHeading: d.h1?.color && isChromatic(d.h1.color) ? d.h1.color : null,
      success: '#2E7D32', warning: '#B26A00', danger: '#C62828', info: '#1565C0',
    },
    header: {
      bg: headerBg, fg: nl.color || h.color || text, hoverBg, hoverFg, activeFg: active.color || null,
      indicator, indicatorColor: pseudo?.bg || borderColor(hv.borderBottom || active.borderBottom) || hoverFg || primary, indicatorHeight: pseudo?.h || '2px',
      activeWeight: active.weight && active.weight !== nl.weight ? active.weight : null, hoverWeight: hv.weight && hv.weight !== nl.weight ? hv.weight : null,
      height: px(h.h) || '72px', fontSize: nl.size || '16px', fontWeight: nl.weight || '500', transform: nl.tt || 'none', tracking: nl.ls || '0',
      linkPadding: nl.pad && nl.pad !== '0px' ? nl.pad : '8px 14px', linkRadius: hv.radius || nl.radius || '0px',
      dropdownBg: dd.bg || '#FFFFFF', dropdownFg: ddl.color || text, dropdownRadius: dd.radius || '8px', dropdownShadow: dd.shadow || '0 8px 24px rgba(0,0,0,.12)',
      dropdownBorder: dd.border || null, logoHeight: px(d.logo?.h) || '32px', sticky: h.sticky ?? true,
    },
    nav: (d.nav?.items || []).slice(0, 7).map(i => ({ label: i.label, children: i.children.slice(0, 7) })),
    footer: footerTokens(d, secondary),
    layout: d.nav?.vertical ? 'left' : 'top', navMode: 'sections',
    surfaces: surfaceTokens(d, bg),
    panel: panelTokens(d, bg),
    shape: {
      radius: rad(d.cards?.[0]?.radius) || rad(d.input?.radius) || '8px', btnRadius: btn.radius || '6px', btnWeight: btn.weight || '600',
      btnTransform: btn.tt || 'none', btnTracking: btn.ls || '0', btnPadding: btn.pad || '10px 20px', inputRadius: d.input?.radius || px(btn.radius) || '6px',
    },
    sources: src,
  };
}

// distinct section/card backgrounds used on the site -> reusable .surface-N classes, site panels and jumbotrons
function surfaceTokens(d, bg) {
  const S = d.surfaces || { bands: [], cards: [] }, seen = new Set(), out = [];
  const add = (o, kind) => {
    if (!o.fg && !o.heading) return;                                   // decorative block without text
    if (o.gradient && /radial|conic/.test(o.gradient)) return;         // decorative blobs
    if (o.radius && /%/.test(o.radius) && parseFloat(o.radius) >= 40) return; // circles
    const key = (o.gradient || o.bg) + kind; if (seen.has(key) || (!o.gradient && o.bg === bg && !o.border)) return; seen.add(key);
    const fg = o.fg && contrast(o.fg, o.bg) >= 4.5 ? o.fg : onColor(o.bg);
    const heading = o.heading && contrast(o.heading, o.bg) >= 3 ? o.heading : fg;
    out.push({ kind, bg: o.bg, gradient: o.gradient || null, fg, heading, border: o.border || null, radius: o.radius && !String(o.radius).includes('%') ? o.radius : null, label: o.sample || null });
  };
  S.bands.slice(0, 6).forEach(o => add(o, 'band')); S.cards.slice(0, 6).forEach(o => add(o, 'card'));
  return out.slice(0, 8);
}
// default panel look = most common card surface
function panelTokens(d, bg) {
  const c = (d.surfaces?.cards || []).find(o => !o.gradient && (o.fg || o.heading) && !/%/.test(o.radius || '') && (o.n >= 2 || o.border || o.radius)) || null;
  if (!c) return null;
  // shape always; background only when neutral (a coloured card stays a .surface-N variant)
  return { bg: hsl(c.bg).s < 0.12 ? c.bg : null, border: c.border ? c.border.split(' ').pop() : null, borderWidth: c.border ? c.border.split(' ')[0] : null, radius: c.radius && !c.radius.includes('%') ? c.radius : null };
}
function footerTokens(d, secondary) {
  const bg = d.footer?.bg || d.footer?.effBg || secondary;
  const ok = c => c && contrast(c, bg) >= 4.5;
  return { bg, fg: ok(d.footer?.color) ? d.footer.color : onColor(bg), link: ok(d.footerLink?.color) ? d.footerLink.color : null };
}
function siteName(d) {
  if (d.meta?.siteName) return d.meta.siteName;
  const host = new URL(d.url).hostname.replace(/^www\./, ''), parts = (d.title || '').split(/\s+[|\-–—:·•]\s+/).map(x => x.trim()).filter(Boolean);
  const alt = (d.logo?.alt || '').toLowerCase();
  return parts.find(p => alt && alt.includes(p.toLowerCase())) || parts.find(p => host.includes(p.toLowerCase().replace(/\s+/g, ''))) || (parts.length > 1 ? parts[parts.length - 1] : parts[0]) || host;
}
// light, tinted section background used on the site (good hero colour)
function heroBg(d, bg) {
  const band = (d.surfaces?.bands || []).find(b => !b.gradient && b.bg !== bg && hsl(b.bg).l > 0.8 && hsl(b.bg).s > 0.1);
  if (band) return band.bg;
  const c = d.colors.find(c => /bg/.test(c.roles) && c.hex !== bg && hsl(c.hex).l > 0.8 && hsl(c.hex).s > 0.15 && c.w > 5);
  return c ? c.hex : null;
}
function hslHex(h, s, l) {
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return hex(`rgb(${f(0) * 255},${f(8) * 255},${f(4) * 255})`);
}
export { contrast };
