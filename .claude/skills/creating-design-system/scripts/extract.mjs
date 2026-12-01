#!/usr/bin/env node
// Usage: node extract.mjs <url> [outDir]
// Opens the site in headless Chrome/Edge, reads real computed styles, hovers the menu, grabs the logo,
// writes extract.json + tokens.json (draft) + header.png + logo.* into outDir, prints a compact summary.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/cdp.mjs';
import { draft } from './lib/draft.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const [url, outArg] = process.argv.slice(2);
if (!url) { console.error('Usage: node extract.mjs <url> [outDir]'); process.exit(1); }
const host = new URL(url).hostname.replace(/^www\./, '');
const out = path.resolve(outArg || path.join('design-systems', host.split('.')[0]));
fs.mkdirSync(out, { recursive: true });

// Licensed fonts -> closest Google Fonts match
const SUBS = { 'helvetica neue': 'Inter', helvetica: 'Inter', arial: 'Arimo', 'segoe ui': 'Open Sans', futura: 'Jost', 'futura pt': 'Jost', gotham: 'Montserrat',
  'proxima nova': 'Figtree', avenir: 'Nunito Sans', 'avenir next': 'Nunito Sans', circular: 'DM Sans', 'circular std': 'DM Sans', graphik: 'Inter', 'gill sans': 'Lato',
  frutiger: 'Hind', univers: 'Roboto', 'din': 'Barlow', 'din pro': 'Barlow', 'neue haas grotesk': 'Inter', 'sf pro': 'Inter', 'sf pro text': 'Inter', 'sf pro display': 'Inter',
  'brandon grotesque': 'Josefin Sans', 'museo sans': 'Mulish', 'akzidenz-grotesk': 'Inter', 'trade gothic': 'Archivo Narrow', 'gt walsheim': 'Outfit',
  'national': 'Work Sans', 'apercu': 'Manrope', 'aktiv grotesk': 'Inter', 'source sans pro': 'Source Sans 3', georgia: 'Gelasio', 'times new roman': 'Tinos', garamond: 'EB Garamond' };

async function googleFont(name) {
  const w = [100, 200, 300, 400, 500, 600, 700, 800, 900];
  const u = `https://fonts.googleapis.com/css?family=${encodeURIComponent(name)}:${[...w, ...w.map(x => x + 'i')].join(',')}`;
  try {
    const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/120' }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return { ok: false };
    const css = await r.text(), faces = [...css.matchAll(/font-style:\s*(\w+);\s*font-weight:\s*(\d+)/g)];
    return { ok: true, weights: [...new Set(faces.filter(f => f[1] === 'normal').map(f => +f[2]))].sort((a, b) => a - b), italic: faces.some(f => f[1] === 'italic') };
  } catch { return { ok: false }; }
}

async function download(src, base) {
  try {
    if (src.startsWith('data:')) {
      const m = src.match(/^data:image\/([\w+]+)(;base64)?,(.*)$/s); const ext = m[1].replace('svg+xml', 'svg');
      const buf = m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]));
      fs.writeFileSync(path.join(out, `${base}.${ext}`), buf); return `${base}.${ext}`;
    }
    const r = await fetch(src, { headers: { Referer: url, 'User-Agent': 'Mozilla/5.0 Chrome/120' }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return null;
    const type = r.headers.get('content-type') || '';
    const ext = /svg/.test(type) || /\.svg(\?|$)/i.test(src) ? 'svg' : /png/.test(type) ? 'png' : /webp/.test(type) ? 'webp' : /gif/.test(type) ? 'gif' : /icon/.test(type) ? 'ico' : 'jpg';
    fs.writeFileSync(path.join(out, `${base}.${ext}`), Buffer.from(await r.arrayBuffer())); return `${base}.${ext}`;
  } catch { return null; }
}
async function saveLogo(l, base) {
  if (!l) return null;
  if (l.type === 'svg') { fs.writeFileSync(path.join(out, `${base}.svg`), l.markup); return `${base}.svg`; }
  return download(l.src, base);
}

const page = await launch();
let d;
try {
  await page.goto(url, 1500);
  // dismiss cookie banners so the header is visible
  await page.evaluate(`(() => { const re=/^(accept|accept all|allow all|agree|ok|got it|godta|godta alle|aksepter|aksepter alle|tillat alle|jeg forstår|i agree|alle akzeptieren|accepter|tout accepter|acceptera|godkänn)/i;
    const b=[...document.querySelectorAll('button, a[role=button], [class*=cookie] a, [id*=cookie] a')].find(e=>re.test((e.innerText||'').trim()) && e.offsetParent);
    if (b) { b.click(); return true } return false })()`).then(c => c && sleep(800));
  // scroll through the page so lazy-loaded sections render, then back to the top
  await page.evaluate(`(async () => { const H = Math.min(document.documentElement.scrollHeight, 20000); for (let y = 0; y < H; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 400)); })()`);
  await page.evaluate('window.scrollTo(0,0)');
  d = await page.evaluate(`(${fs.readFileSync(path.join(here, 'lib/page-extract.js'), 'utf8')})()`);
  d.hover = {};
  let shot = false;
  for (const t of d.hoverTargets) {
    await page.hover(t.x, t.y); await sleep(500);
    d.hover[t.key] = await page.evaluate(`window.__dsx.after(${JSON.stringify(t.key)})`);
    if (t.key === 'navDropdown') { await page.screenshot(path.join(out, 'header.png'), { x: 0, y: 0, width: 1440, height: 520 }); shot = true; }
    await page.hover(5, 890); await sleep(250);
  }
  if (!shot) await page.screenshot(path.join(out, 'header.png'), { x: 0, y: 0, width: 1440, height: 520 });
} finally { await page.close(); }

// cross-origin stylesheets the page could not read: scan for vars and @font-face in Node
for (const href of d.blocked) {
  try {
    const css = await (await fetch(href, { signal: AbortSignal.timeout(6000) })).text();
    for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-f]{3,8}|rgba?\([^)]+\))/gi)) if (Object.keys(d.vars).length < 80) d.vars[m[1]] ??= m[2];
    for (const m of css.matchAll(/@font-face\s*{[^}]*font-family:\s*["']?([^;"']+)/gi)) d.faces.push({ family: m[1], from: 'css' });
  } catch {}
}

// fonts: availability on Google Fonts + substitutes
const fams = [...new Set([d.p?.font, d.body?.font, d.h1?.font, d.h2?.font, d.nav?.link?.font, d.buttons[0]?.font, ...d.fonts.map(f => f[0])].filter(Boolean))].slice(0, 6);
const gfonts = {};
await Promise.all(fams.map(async f => {
  gfonts[f] = await googleFont(f); if (gfonts[f].ok) return;
  const base = f.replace(/[-_\s]+(var|variable|vf|pro|std|web|text|display|regular)$/i, '').trim(), first = base.split(/[\s-]/)[0];
  for (const c of [SUBS[f.toLowerCase()], SUBS[base.toLowerCase()], base !== f && base, `${first} Sans`].filter(Boolean)) {
    const g = await googleFont(c); if (g.ok) { gfonts[f].suggest = c; gfonts[c] = g; return; }
  }
  gfonts[f].suggest = 'Inter'; gfonts.Inter ||= await googleFont('Inter');
}));
d.gfonts = gfonts;

const logoFile = await saveLogo(d.logo, 'logo'), logoFooterFile = await saveLogo(d.logoFooter, 'logo-footer');
if (d.logo && !d.logo.colors && logoFile?.endsWith('.svg')) { // colours from a downloaded svg
  const svg = fs.readFileSync(path.join(out, logoFile), 'utf8'), n = {};
  for (const m of svg.matchAll(/(?:fill|stroke|stop-color)\s*[:=]\s*["']?(#[0-9a-f]{3,6})/gi)) n[m[1].toUpperCase()] = (n[m[1].toUpperCase()] || 0) + 1;
  d.logo.colors = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
}
const tokens = draft(d, gfonts);
tokens.logo = logoFile; tokens.logoFooter = logoFooterFile;
if (!tokens.logo && d.icons[0]) tokens.logo = await download(d.icons.sort((a, b) => parseInt(b.sizes) - parseInt(a.sizes) || 0)[0].href, 'logo');
if (tokens.logoFooter && fs.readFileSync(path.join(out, tokens.logoFooter)).equals(fs.readFileSync(path.join(out, tokens.logo || tokens.logoFooter)))) { fs.rmSync(path.join(out, tokens.logoFooter)); tokens.logoFooter = null; }
tokens.extractedAt = new Date().toISOString().slice(0, 10);

delete d.hoverTargets;
fs.writeFileSync(path.join(out, 'extract.json'), JSON.stringify(d, null, 1));
const tPath = path.join(out, fs.existsSync(path.join(out, 'tokens.json')) ? 'tokens.draft.json' : 'tokens.json');
fs.writeFileSync(tPath, JSON.stringify(tokens, null, 2));

// ---- compact summary for Claude (stdout) ----
const s = o => !o ? '-' : [o.color && `fg ${o.color}`, o.bg && `bg ${o.bg}`, o.font && `${o.font} ${o.weight} ${o.size}`, o.tt, o.ls && `ls ${o.ls}`, o.deco, o.radius && `r ${o.radius}`, o.border && `border ${o.border}`, o.borderBottom && `border-bottom ${o.borderBottom}`, o.shadow && `shadow ${o.shadow}`, o.indicator && `${o.indicator.pseudo} bar ${o.indicator.bg} h${o.indicator.h} w${o.indicator.w}${o.indicator.transform ? ' ' + o.indicator.transform : ''}${o.indicator.opacity !== '1' ? ' op' + o.indicator.opacity : ''}`, o.pad && o.pad !== '0px' && `pad ${o.pad}`].filter(Boolean).join(' | ');
const L = [];
L.push(`SOURCE ${d.url} — "${d.title}" lang=${d.lang || '?'}${d.meta.themeColor ? ' theme-color=' + d.meta.themeColor : ''}`);
L.push(`OUT ${out}`);
L.push(`FONTS ${Object.entries(gfonts).map(([f, g]) => g.ok ? `${f} ✓google [${g.weights.join(',')}${g.italic ? ' +italic' : ''}]` : `${f} ✗not-google → ${g.suggest}`).join(' ; ')}${d.typekit ? ' ; TYPEKIT used' : ''}`);
L.push(`  body: ${s(d.p || d.body)}\n  h1: ${s(d.h1)}\n  h2: ${s(d.h2)}\n  h3: ${s(d.h3)}`);
L.push(`COLORS (weighted, roles): ${d.colors.slice(0, 16).map(c => `${c.hex}·${c.w}·${c.roles}`).join('  ')}`);
if (Object.keys(d.vars).length) L.push(`ROOT VARS: ${Object.entries(d.vars).slice(0, 30).map(([k, v]) => `${k}:${v}`).join('  ')}`);
L.push(`HEADER ${s(d.header)} | h ${d.header?.h}px | sticky ${d.header?.sticky}`);
L.push(`  nav link: ${s(d.nav.link)}${d.nav.hamburgerOnly ? '  (HAMBURGER ONLY on desktop)' : ''}${d.nav.vertical ? '  (VERTICAL SIDEBAR NAV found -> layout left)' : ''} | gap ${d.nav.gap}`);
L.push(`  hover:    ${s(d.hover.navLink?.self)}${d.hover.navLink?.li?.bg ? ' | li bg ' + d.hover.navLink.li.bg : ''}`);
L.push(`  active:   ${s(d.nav.active)}`);
L.push(`  dropdown: ${s(d.hover.navDropdown?.dropdown || d.nav.dropdownHidden)}  link: ${s(d.hover.navDropdown?.dropdownLink)}`);
L.push(`  search:   ${s(d.nav.search)}`);
L.push(`  MENU: ${d.nav.items.map(i => i.label + (i.children.length ? `[${i.children.join(', ')}]` : '')).join(' | ')}`);
const bt = {}; d.buttons.forEach(b => { const k = s({ ...b, pad: null, text: null }); (bt[k] ||= []).push(b.text); });
L.push(`BUTTONS: ${Object.entries(bt).slice(0, 4).map(([k, v]) => `${k} "${v[0]}" ×${v.length}`).join('\n         ')}`);
L.push(`  hover: ${s(d.hover.button?.self)}`);
L.push(`LINKS ${d.links.map(([c, n]) => `${c}×${n}`).join(' ')} | INPUT ${s(d.input)} | CARD ${s(d.cards[0])}`);
const sf = o => `${o.gradient ? 'gradient ' + o.gradient.slice(0, 60) : 'bg ' + o.bg}${o.fg ? ' fg ' + o.fg : ''}${o.heading ? ' h ' + o.heading : ''}${o.border ? ' border ' + o.border : ''}${o.radius ? ' r ' + o.radius : ''}${o.shadow ? ' shadow' : ''} ×${o.n}${o.sample ? ` "${o.sample.slice(0, 24)}"` : ''}`;
L.push(`SURFACES bands: ${d.surfaces.bands.slice(0, 6).map(sf).join(' ; ') || '-'}`);
L.push(`  cards: ${d.surfaces.cards.slice(0, 6).map(sf).join(' ; ') || '-'}`);
L.push(`FOOTER ${s(d.footer)} | link ${s(d.footerLink)}`);
L.push(`LOGO ${tokens.logo || 'none'} ${d.logo ? `${d.logo.w}x${d.logo.h} ${d.logo.type}${d.logo.colors?.length ? ' colours ' + d.logo.colors.join(',') : ''}` : ''} | footer logo ${tokens.logoFooter || 'none (reuses header logo)'}`);
L.push(`DRAFT ${path.basename(tPath)}: ${Object.entries(tokens.colors).slice(0, 5).map(([k, v]) => `${k}=${v} (${tokens.sources[k] || ''})`).join('; ')}`);
L.push(`  surfaces: ${tokens.surfaces.map(x => `${x.kind}:${x.gradient ? 'gradient' : x.bg}/${x.fg}`).join(' ')} | panel: ${JSON.stringify(tokens.panel)}`);
L.push(`  header: indicator=${tokens.header.indicator} hoverBg=${tokens.header.hoverBg} hoverFg=${tokens.header.hoverFg} activeFg=${tokens.header.activeFg} activeWeight=${tokens.header.activeWeight} indicatorColor=${tokens.header.indicatorColor}`);
L.push(`SCREENSHOT ${path.join(out, 'header.png')} (menu dropdown hovered if one exists)`);
console.log(L.join('\n'));
