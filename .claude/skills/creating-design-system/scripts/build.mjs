#!/usr/bin/env node
// Usage: node build.mjs <outDir>
// Reads <outDir>/tokens.json (+ optional theme.css, logo files) and writes <outDir>/index.html (single self-contained file).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scale, onColor, ensureContrast, contrast, mix, isDark, hex } from './lib/color.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), assets = path.join(here, '..', 'assets');
const out = path.resolve(process.argv[2] || '.');
const T = JSON.parse(fs.readFileSync(path.join(out, 'tokens.json'), 'utf8'));
const ex = fs.existsSync(path.join(out, 'extract.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'extract.json'), 'utf8')) : {};
const C = { bg: '#FFFFFF', text: '#1A1A1A', success: '#2E7D32', warning: '#B26A00', danger: '#C62828', info: '#1565C0', ...T.colors };
C.surface ||= isDark(C.bg) ? mix(C.bg, '#fff', 0.06) : '#FFFFFF';
C.muted ||= mix(C.text, C.bg, 0.38); C.border ||= mix(C.text, C.bg, 0.82);
C.extra1 ||= mix(C.primary, C.accent, 0.5); C.extra2 ||= mix(C.secondary, C.accent, 0.4);
const H = T.header || {}, F = T.fonts || {}, S = T.shape || {}, FT = T.footer || {};
const warn = [];

// ---------- tokens -> CSS variables ----------
const v = {};
for (const n of ['primary', 'secondary', 'accent', 'extra1', 'extra2', 'success', 'warning', 'danger', 'info']) {
  const sc = scale(C[n]); v[`--${n}`] = sc[500];
  for (const k of [50, 100, 200, 300, 400, 600, 700, 800, 900]) v[`--${n}-${k}`] = sc[k];
  v[`--${n}-fg`] = onColor(sc[500], C.text && isDark(C.text) ? C.text : '#111111');
  if (contrast(sc[500], v[`--${n}-fg`]) < 4.5 && ['primary', 'secondary', 'danger'].includes(n)) warn.push(`${n} ${sc[500]} with ${v[`--${n}-fg`]} text is only ${contrast(sc[500], v[`--${n}-fg`]).toFixed(1)}:1 (buttons use it)`);
  // make -700 usable as text on -50 tints
  v[`--${n}-700`] = ensureContrast(sc[700], sc[50], 4.5);
}
Object.assign(v, {
  '--bg': C.bg, '--surface': C.surface, '--surface-2': mix(C.surface, C.text, 0.04), '--text': C.text, '--muted': ensureContrast(C.muted, C.surface, 4.5), '--border': C.border,
  '--heading-color': T.colors.heading ? ensureContrast(T.colors.heading, C.bg, 3) : C.text, '--link': ensureContrast(C.primary, C.bg, 4.5), '--link-hover': ensureContrast(scale(C.primary)[700], C.bg, 4.5),
  '--primary-text': ensureContrast(C.primary, C.surface, 4.5), '--focus': ensureContrast(C.primary, C.bg, 3), '--focus-ring': mix(C.primary, C.bg, 0.75),
  '--code-bg': isDark(C.secondary) ? C.secondary : '#1E1E24', '--code-fg': '#F4F4F5', '--tooltip-bg': isDark(C.secondary) ? C.secondary : '#1F2328', '--tooltip-fg': '#FFFFFF',
  '--disabled-bg': mix(C.surface, C.text, 0.06), '--disabled-fg': mix(C.text, C.surface, 0.55),
  '--input-bg': C.surface, '--input-border': mix(C.text, C.surface, 0.68), '--input-border-w': '1px', '--input-radius': S.inputRadius || '6px',
  '--table-head-bg': mix(C.surface, C.primary, 0.06), '--table-head-fg': C.text, '--hero-bg': T.colors.hero || mix(C.primary, C.bg, 0.88), '--hero-heading': ensureContrast(T.colors.heroHeading || C.primary, T.colors.hero || mix(C.primary, C.bg, 0.88), 3),
  '--font-body': stack(F.body, 'sans'), '--font-heading': stack(F.heading || F.body, 'sans'), '--font-nav': stack(F.nav || F.body, 'sans'),
  '--font-mono': stack(F.mono || 'JetBrains Mono', 'mono'), '--font-accent': stack(F.accent || F.heading || F.body, 'sans'),
  '--body-weight': F.bodyWeight || 400, '--strong-weight': Math.min(900, Math.max(600, (F.bodyWeight || 400) + 300)), '--heading-weight': F.headingWeight || 700,
  '--heading-transform': F.headingTransform || 'none', '--heading-tracking': F.headingTracking || '0',
  '--radius-sm': `calc(min(${S.radius || '8px'}, 20px) * .5)`, '--radius': `min(${S.radius || '8px'}, 20px)`, '--radius-lg': S.radiusLg ? `min(${S.radiusLg}, 28px)` : `calc(min(${S.radius || '8px'}, 20px) * 1.5)`, '--radius-pill': '999px',
  '--btn-radius': S.btnRadius || '6px', '--btn-weight': S.btnWeight || 600, '--btn-transform': S.btnTransform || 'none', '--btn-tracking': S.btnTracking || '0',
  '--btn-pad': clampPad(S.btnPadding || '10px 20px'), '--btn-border-w': S.btnBorderWidth || '2px', '--panel-border-w': S.borderWidth || '1px',
  '--space-1': '4px', '--space-2': '8px', '--space-3': '12px', '--space-4': '16px', '--space-5': '24px', '--space-6': '32px', '--space-7': '48px', '--space-8': '64px',
  '--header-bg': H.bg || C.surface, '--header-fg': H.fg || C.text, '--header-hover-bg': H.hoverBg || 'transparent', '--header-hover-fg': H.hoverFg || H.fg || C.text,
  '--header-active-fg': H.activeFg || H.hoverFg || H.fg || C.text, '--header-active-weight': H.activeWeight || H.fontWeight || 500, '--header-hover-weight': H.hoverWeight || H.fontWeight || 500,
  '--header-ind-color': H.indicatorColor || C.primary, '--header-ind-h': H.indicatorHeight || '2px', '--header-h': H.height ? `max(64px, min(${H.height}, 110px))` : '72px',
  '--header-border': H.border || 'none',
  '--nav-size': H.fontSize || '16px', '--nav-weight': H.fontWeight || 500, '--nav-transform': H.transform || 'none', '--nav-tracking': H.tracking || '0',
  '--nav-pad': clampPad(H.linkPadding || '8px 14px', 6), '--nav-radius': H.linkRadius || '0px', '--nav-gap': H.gap || '4px', '--nav-ind-inset': H.indicatorInset || padX(H.linkPadding || '8px 14px'),
  '--dd-bg': H.dropdownBg || C.surface, '--dd-fg': H.dropdownFg || C.text, '--dd-hover-bg': H.dropdownHoverBg || H.hoverBg || mix(H.dropdownBg || C.surface, C.primary, 0.1),
  '--dd-radius': H.dropdownRadius || '8px', '--dd-shadow': H.dropdownShadow || '0 8px 24px rgba(0,0,0,.12)', '--dd-border': H.dropdownBorder || `1px solid ${C.border}`,
  '--logo-h': H.logoHeight ? `min(${H.logoHeight}, 56px)` : '32px',
  '--search-bg': C.surface, '--search-border': mix(H.fg || C.text, H.bg || C.surface, 0.7), '--search-btn-bg': H.searchBtnBg || C.primary, '--search-btn-fg': onColor(H.searchBtnBg || C.primary),
  '--footer-bg': FT.bg || C.secondary, '--footer-fg': FT.fg || onColor(FT.bg || C.secondary), '--footer-link': FT.link || FT.fg || onColor(FT.bg || C.secondary), '--footer-line': mix(FT.bg || C.secondary, FT.fg || '#fff', 0.2),
});
if (contrast(v['--header-fg'], hex(v['--header-bg']) || C.bg) < 4.5) warn.push(`header text ${v['--header-fg']} on ${v['--header-bg']} is ${contrast(v['--header-fg'], hex(v['--header-bg']) || C.bg).toFixed(1)}:1`);
if (contrast(v['--footer-fg'], v['--footer-bg']) < 4.5) warn.push(`footer text ${v['--footer-fg']} on ${v['--footer-bg']} is ${contrast(v['--footer-fg'], v['--footer-bg']).toFixed(1)}:1`);
const P = T.panel || {};
Object.assign(v, {
  '--panel-bg': P.bg || C.surface, '--panel-border-color': P.border || C.border, '--panel-head-bg': mix(P.bg || C.surface, C.text, 0.04),
  '--panel-radius': P.radius ? `min(${P.radius}, 28px)` : 'var(--radius-lg)', ...(P.borderWidth ? { '--panel-border-w': P.borderWidth } : {}),
});
Object.assign(v, T.vars || {}); // raw overrides: { "--any-token": "value" }

function stack(f, kind) {
  const fall = kind === 'mono' ? "ui-monospace, 'Cascadia Code', Consolas, monospace" : /serif|slab|garamond|playfair|merriweather|lora|bitter|georgia/i.test(f || '') && !/sans/i.test(f) ? 'Georgia, serif' : "system-ui, -apple-system, 'Segoe UI', sans-serif";
  return f ? `'${f.replace(/'/g, '')}', ${fall}` : fall;
}
function clampPad(p, maxY = 18) { const [y, x = y] = p.split(/\s+/).map(parseFloat); return `${Math.min(Math.max(y, 4), maxY)}px ${Math.min(Math.max(x, 8), 40)}px`; }
function padX(p) { const a = p.split(/\s+/); return a[1] || a[0]; }
const sources = T.sources || {};
const rootCss = `/* ${T.name} design tokens. Source: ${T.source || 'original design'}${T.extractedAt ? `, extracted ${T.extractedAt}` : ''} with scripts/extract.mjs.\n${Object.entries(sources).map(([k, s]) => `   --${k}: ${C[k] || ''} — ${s}`).join('\n')}${F.note ? `\n   Fonts: ${F.note}` : ''} */\n:root{\n${Object.entries(v).map(([k, x]) => `  ${k}:${x};`).join('\n')}\n}`;

// ---------- grid (Bootstrap-compatible, generated) ----------
function grid() {
  const bps = [['', 0], ['sm', 576], ['md', 768], ['lg', 992], ['xl', 1200], ['xxl', 1400]], gut = ['0', '.25rem', '.5rem', '1rem', '1.5rem', '3rem'];
  const cont = { sm: 540, md: 720, lg: 960, xl: 1140, xxl: 1320 };
  let s = `.container,.container-fluid,.container-xl{width:100%;padding-inline:max(16px,calc(var(--gx,1.5rem)*.5));margin-inline:auto}\n.row{--gx:1.5rem;--gy:0;display:flex;flex-wrap:wrap;margin-top:calc(-1*var(--gy));margin-inline:calc(-.5*var(--gx))}\n.row>*{flex-shrink:0;width:100%;max-width:100%;padding-inline:calc(var(--gx)*.5);margin-top:var(--gy)}\n`;
  for (const [bp, min] of bps) {
    const ins = bp ? `-${bp}` : '', alias = bp ? '' : '-xs';
    let r = '';
    const sel = (base, n = '') => [`.${base}${ins}${n}`, ...(alias ? [`.${base}${alias}${n}`] : [])].join(',');
    r += `${sel('col')}{flex:1 0 0%}${sel('col', '-auto')}{flex:0 0 auto;width:auto}`;
    for (let i = 1; i <= 12; i++) r += `${sel('col', '-' + i)}{flex:0 0 auto;width:${+(i / 12 * 100).toFixed(6)}%}`;
    for (let i = 0; i < 12; i++) r += `${sel('offset', '-' + i)}{margin-left:${i ? +(i / 12 * 100).toFixed(6) + '%' : '0'}}`;
    gut.forEach((g, i) => { r += `${sel('g', '-' + i)}{--gx:${g};--gy:${g}}${sel('gx', '-' + i)}{--gx:${g}}${sel('gy', '-' + i)}{--gy:${g}}`; });
    r += `${sel('d', '-none')}{display:none!important}${sel('d', '-block')}{display:block!important}${sel('d', '-flex')}{display:flex!important}`;
    if (bp && cont[bp]) r += `.container{max-width:${cont[bp]}px}`;
    if (bp === 'xl') r += `.container-xl{max-width:1240px}`;
    s += min ? `@media (min-width:${min}px){${r}}\n` : r + '\n';
  }
  return s.replace('.container-xl{max-width:1240px}', `.container-xl{max-width:min(${T.containerMax || '1240px'},100%)}`);
}

// ---------- logo ----------
function logo(file) {
  if (!file || !fs.existsSync(path.join(out, file))) return `<span class="wordmark">${esc(T.name)}</span>`;
  const p = path.join(out, file), ext = path.extname(p).slice(1).toLowerCase();
  if (ext === 'svg') {
    let s = fs.readFileSync(p, 'utf8').replace(/<\?xml[^>]*>|<!DOCTYPE[^>]*>|<!--[\s\S]*?-->/g, '').trim();
    s = s.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '');
    let n = 0; const ids = new Map(); // make ids unique so header + footer copies don't collide
    s = s.replace(/\sid="([^"]+)"/g, (m, id) => { const nid = `${file.replace(/\W/g, '')}-${id}`; ids.set(id, nid); n++; return ` id="${nid}"`; });
    for (const [o, nn] of ids) s = s.split(`#${o})`).join(`#${nn})`).split(`"#${o}"`).join(`"#${nn}"`);
    return s.replace('<svg', `<svg role="img" aria-label="${esc(T.name)}"`);
  }
  const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon' }[ext] || 'image/png';
  return `<img src="data:${mime};base64,${fs.readFileSync(p).toString('base64')}" alt="${esc(T.name)}">`;
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- nav, footer, fonts, sources ----------
const chev = '<svg class="icon" aria-hidden="true"><use href="#i-chevron"/></svg>';
const navItems = (T.nav?.length ? T.nav : [{ label: 'Products', children: ['Overview', 'Features', 'Pricing'] }, { label: 'Solutions', children: ['For teams', 'For enterprise'] }, { label: 'Resources' }, { label: 'About' }, { label: 'Contact' }]);
// navigation: the page's sections go where the site's own menu is (header = "top", sidebar = "left")
const SECTION_NAV = [
  { label: 'Foundations', children: [['Colours', 'colors'], ['Fonts', 'fonts'], ['Grid', 'grid']] },
  { label: 'Components', children: [['Buttons', 'buttons'], ['Tabs', 'tabs'], ['Forms', 'forms'], ['Tables', 'tables'], ['Board', 'board'], ['Modals', 'modals'], ['Spinner & overlay', 'spinner']] },
  { label: 'Content', children: [['Panels & alerts', 'panels'], ['Images & video', 'media']] },
  { label: 'Dashboard', href: 'dashboard' },
  { label: 'Header & footer', href: 'header-footer' },
];
const navMode = T.navMode || 'sections', layout = T.layout || 'top';
const siteItems = navItems.map(it => ({ label: it.label, href: 'top', children: (it.children || []).map(c => [c, 'top']) }));
const renderNav = (items, activeFirst, indent = '        ') => items.map((it, i) => it.children?.length
  ? `${indent}<li class="nav-item has-sub"><button class="nav-link" aria-expanded="false" aria-haspopup="true"${activeFirst && i === 0 ? ' aria-current="page"' : ''}>${esc(it.label)}${chev}</button><ul class="sub-menu">${it.children.map(([l, h]) => `<li><a href="#${h}">${esc(l)}</a></li>`).join('')}</ul></li>`
  : `${indent}<li class="nav-item"><a class="nav-link" href="#${it.href || 'top'}"${activeFirst && i === 0 ? ' aria-current="page"' : ''}>${esc(it.label)}</a></li>`).join('\n');
const sectionsInHeader = navMode === 'sections' && layout !== 'left';
const nav = sectionsInHeader ? renderNav(SECTION_NAV, false) : renderNav(siteItems, true);
const sideNav = layout === 'left'
  ? `<nav class="side-nav" aria-label="Sections">${SECTION_NAV.map(g => g.children ? `<h3>${esc(g.label)}</h3><ul>${g.children.map(([l, h]) => `<li><a href="#${h}">${esc(l)}</a></li>`).join('')}</ul>` : `<ul><li><a href="#${g.href}">${esc(g.label)}</a></li></ul>`).join('')}</nav>`
  : navMode === 'site'
    ? `<nav class="toc" aria-label="Sections"><ol>${SECTION_NAV.flatMap(g => g.children || [[g.label, g.href]]).map(([l, h]) => `<li><a href="#${h}">${esc(l)}</a></li>`).join('')}</ol></nav>`
    : '';
const headerDemo = sectionsInHeader ? `  <h3>The site's original menu</h3>
  <div class="site-header site-header-demo" role="presentation"><div class="header-inner"><span class="brand">${'{{LOGO}}'}</span><nav class="main-nav" aria-label="Original site menu (example)"><ul class="nav-list">
${renderNav(siteItems, true)}
  </ul></nav></div></div>` : '';
const headerText = sectionsInHeader
  ? "The header at the top of this page is the component: logo, menu with dropdowns, and search. It is sticky, and below 992px the menu collapses behind a hamburger button. Its font, colours, hover and active styles are taken from the reference site, and here it doubles as this page's navigation. Below is the same header with the site's own menu items. The footer is at the bottom of this page."
  : layout === 'left'
    ? "The header at the top of this page is the component: logo, menu with dropdowns, and search, with the site's own menu items. The reference site navigates with a sidebar, so this page's sections are in a sidebar styled like the site's menu. The footer is at the bottom of this page."
    : "The header at the top of this page is the component: logo, main menu with dropdowns, and search. It is sticky, and below 992px the menu collapses behind a hamburger button. The menu items and their hover and active styles are taken from the reference site. The footer is at the bottom of this page.";
const groups = navItems.filter(i => i.children?.length).slice(0, 3);
const footerCols = (groups.length ? groups : [{ label: 'Menu', children: navItems.map(i => i.label) }]).map(g =>
  `      <div class="col-6 col-md-4 col-lg-${groups.length === 3 ? 2 : 4}"><h3>${esc(g.label)}</h3><ul>${g.children.slice(0, 6).map(c => `<li><a href="#top">${esc(c)}</a></li>`).join('')}</ul></div>`).join('\n') +
  `\n      <div class="col-12 col-md-4 col-lg-2"><h3>Contact</h3><ul><li><a href="#top">hello@example.com</a></li><li><a href="#top">+47 000 00 000</a></li></ul></div>`;

const fams = [...new Set([F.body, F.heading, F.nav, F.accent, F.mono || 'JetBrains Mono'].filter(Boolean))];
const gW = f => ex.gfonts?.[f]?.ok ? ex.gfonts[f] : null;
const fontsUrl = 'https://fonts.googleapis.com/css?family=' + fams.map(f => {
  const g = gW(f), ws = g?.weights?.length ? g.weights : [300, 400, 500, 600, 700];
  return encodeURIComponent(f).replace(/%20/g, '+') + ':' + [...ws, ...(g ? (g.italic ? ws.map(w => w + 'i') : []) : ['400i', '700i'])].join(',');
}).join('|') + '&display=swap';
const card = (f, role, sample) => { if (!f) return ''; const g = gW(f); return `<div class="font-card" data-font="'${esc(f)}'" data-weights="${(g?.weights?.length ? g.weights : [300, 400, 500, 600, 700]).join(',')}" data-italic="${!g || g.italic ? 1 : 0}"${sample ? ` data-sample="${esc(sample)}"` : ''}><h3 class="mt-0">${esc(f)}</h3><p class="font-role">${role}</p></div>`; };
const roleOf = f => [F.body === f && 'body text', F.heading === f && 'headings', F.nav === f && 'menu'].filter(Boolean).join(', ');
const fontCards = [...new Set([F.body, F.heading, F.nav].filter(Boolean))].map(f => card(f, `Primary · ${roleOf(f)} · <code>${F.body === f ? '--font-body' : F.heading === f ? '--font-heading' : '--font-nav'}</code>`)).join('\n  ') +
  (F.accent ? card(F.accent, 'Secondary · quotes, figures and accents · <code>--font-accent</code>') : '') +
  card(F.mono || 'JetBrains Mono', 'Code · <code>--font-mono</code>', 'const x = await fetch(url); // 0O 1lI {}');
const srcRows = Object.entries(sources);
const sourcesHtml = srcRows.length ? `<div class="table-wrap"><table class="table table-sm source-table"><thead><tr><th>Token</th><th>Value</th><th>How it was obtained</th></tr></thead><tbody>${srcRows.map(([k, s]) => `<tr><td><code>--${esc(k)}</code></td><td><span style="display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;margin-right:6px;background:${esc(C[k] || v['--' + k] || 'transparent')};border:1px solid var(--border)"></span>${esc(C[k] || v['--' + k] || '')}</td><td>${esc(s)}</td></tr>`).join('')}</tbody></table></div><p class="text-muted small">Source: ${T.source ? `<a href="${esc(T.source)}">${esc(T.source)}</a>` : 'original design'}${T.extractedAt ? `, extracted ${T.extractedAt}` : ''}. Tints and shades (50–900) are mixed from these values by the build script.</p>` : '<p class="text-muted">Original palette, not taken from a reference site.</p>';

// ---------- site surfaces (bands = full-width sections, cards = panels) ----------
const SF = (T.surfaces || []).filter(x => x && (x.bg || x.gradient));
const surfaceCss = SF.map((x, i) => {
  const n = i + 1, fg = x.fg || onColor(x.bg), hd = x.heading || fg;
  return `.surface-${n}{--s-bg:${x.bg};--s-fg:${fg};background:${x.gradient || x.bg};color:${fg}${x.border ? `;border:${x.border}` : ''}}.surface-${n} :is(h1,h2,h3,h4){color:${hd}}` +
    `.panel.surface-${n}{--pc:${x.border ? x.border.split(' ').pop() : mix(x.bg, fg, 0.15)};--ph:${mix(x.bg, fg, 0.08)};--phf:${hd}${x.radius ? `;border-radius:min(${x.radius},28px)` : ''}}` +
    `.jumbotron.surface-${n}{--j:${x.bg};--jf:${fg}}.jumbotron.surface-${n} :is(h1,h2){color:${hd}}`;
}).join('\n');
const sfLabel = (x, i) => esc(x.label || `${x.kind === 'band' ? 'Section' : 'Card'} ${i + 1}`);
const cards = SF.map((x, i) => [x, i]).filter(([x]) => x.kind === 'card'), bands = SF.map((x, i) => [x, i]).filter(([x]) => x.kind === 'band');
const surfaceSwatches = SF.length ? `  <h3>Surfaces used on the site</h3>
  <p class="text-muted">Section and card backgrounds found on the reference site, with their text and heading colours. Use them with <code>.surface-1</code> to <code>.surface-${SF.length}</code> on any element, panel or jumbotron.</p>
  <div class="row g-3 mb-5">${SF.map((x, i) => `<div class="col-12 col-sm-6 col-lg-3"><div class="surface-swatch surface-${i + 1}"><b>${sfLabel(x, i)}</b><span><code>.surface-${i + 1}</code> · ${x.kind}<br><code>${esc(x.gradient ? 'gradient' : x.bg)} / ${esc(x.fg || '')}</code></span></div></div>`).join('')}</div>` : '';
const sitePanels = cards.length ? `  <h3>Panels in the site's own colours</h3>
  <div class="demo" data-code>
    <div class="row g-4">${cards.map(([x, i]) => `
      <div class="col-12 col-md-6 col-lg-4"><div class="panel surface-${i + 1}"><div class="panel-header">${sfLabel(x, i)}</div><div class="panel-body"><p>Card surface from the site: <code>.panel.surface-${i + 1}</code></p></div></div></div>`).join('')}
    </div>
  </div>` : '';
const siteBands = bands.length ? `  <h3>Jumbotrons in the site's section colours</h3>
  <div class="demo" data-code>${bands.map(([x, i]) => `
    <div class="jumbotron jumbotron-sm surface-${i + 1}"><h2>${sfLabel(x, i)}</h2><p>Full-width section style from the site: <code>.jumbotron.surface-${i + 1}</code></p></div>`).join('')}
  </div>` : '';

// ---------- assemble ----------
const theme = fs.existsSync(path.join(out, 'theme.css')) ? '\n/* ===== theme.css (brand-specific overrides) ===== */\n' + fs.readFileSync(path.join(out, 'theme.css'), 'utf8') : '';
const footerDark = isDark(v['--footer-bg']);
const map = {
  NAME: esc(T.name), TAGLINE: esc(T.tagline || ''), FONTS_URL: fontsUrl,
  CSS: rootCss + '\n' + grid() + fs.readFileSync(path.join(assets, 'base.css'), 'utf8') + (surfaceCss ? '\n/* site surfaces */\n' + surfaceCss + '\n' : '') + theme,
  SURFACE_SWATCHES: surfaceSwatches, SITE_PANELS: sitePanels, SITE_BANDS: siteBands,
  JS: fs.readFileSync(path.join(assets, 'components.js'), 'utf8'),
  LOGO: logo(T.logo), LOGO_FOOTER: logo(T.logoFooter || T.logo), FOOTER_LOGO_CLASS: !T.logoFooter && T.logo && footerDark && !T.keepFooterLogoColors ? 'logo-on-dark' : '',
  NAV: nav, SIDE_NAV: sideNav, LAYOUT_CLASS: sideNav && layout === 'left' ? 'has-side' : sideNav ? '' : 'no-side', HEADER_DEMO: headerDemo, HEADER_TEXT: esc(headerText), FOOTER_COLS: footerCols, INDICATOR: H.indicator || 'bar', YEAR: new Date().getFullYear(),
  SOURCE_NOTE: T.source ? `Design tokens derived from ${esc(new URL(T.source).hostname)}` : 'Original design', SOURCES: sourcesHtml,
  FONT_CARDS: fontCards, FONT_NOTE: esc(F.note || `${F.body} for text${F.heading && F.heading !== F.body ? `, ${F.heading} for headings` : ''}, ${F.mono || 'JetBrains Mono'} for code.`),
};
let html = fs.readFileSync(path.join(assets, 'template.html'), 'utf8');
for (let pass = 0; pass < 2; pass++) html = html.replace(/{{(\w+)}}/g, (m, k) => (k in map ? String(map[k]) : m));
if (T.lang) html = html.replace('<html lang="en">', `<html lang="${esc(T.lang)}">`);
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log(`BUILT ${path.join(out, 'index.html')} (${(html.length / 1024).toFixed(0)} KB)`);
if (warn.length) console.log('CONTRAST WARNINGS:\n  ' + warn.join('\n  '));
