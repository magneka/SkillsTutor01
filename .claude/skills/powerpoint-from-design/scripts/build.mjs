#!/usr/bin/env node
// Usage: node build.mjs <design-system-folder> [out.pptx] [--no-samples] [--content=outline.json]
// Builds a PowerPoint template (16:9) from design-systems/<slug>/tokens.json (+ logo):
//  - 6 slide layouts with real placeholders: Title, Section, Title+Content, Two columns, Three cards, Closing
//  - theme fonts + theme colour palette (accent1-6) patched from the tokens, so the PowerPoint colour picker shows brand colours
//  - sample slides (one per layout) unless --no-samples
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, 'x.js'));
let PptxGenJS, JSZip;
try { PptxGenJS = require('pptxgenjs'); JSZip = require('jszip'); }
catch { console.error(`Missing dependency. Run: npm install --prefix ${here}`); process.exit(1); }

const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const contentArg = args.find((a) => a.startsWith('--content='))?.slice(10);
const [dsArg, outArg] = args.filter((a) => !a.startsWith('--'));
if (!dsArg) { console.error('Usage: node build.mjs <design-system-folder> [out.pptx] [--no-samples]'); process.exit(1); }
const ds = path.resolve(dsArg);
const tokFile = path.join(ds, 'tokens.json');
if (!fs.existsSync(tokFile)) { console.error(`No tokens.json in ${ds}. Create the design system with the creating-design-system skill first.`); process.exit(1); }
const T = JSON.parse(fs.readFileSync(tokFile, 'utf8'));
const out = path.resolve(outArg || path.join(ds, `${T.slug || path.basename(ds)}-template.pptx`));

// ---------- tokens ----------
const hex = (c, d) => (/^#?[0-9a-f]{6}$/i.test(c || '') ? c.replace('#', '').toUpperCase() : d);
const C = T.colors || {};
const col = {
  primary: hex(C.primary, '1F4E79'), secondary: hex(C.secondary, '14324F'), accent: hex(C.accent, 'F2B705'),
  extra1: hex(C.extra1, hex(C.accent, 'F2B705')), extra2: hex(C.extra2, hex(C.primary, '1F4E79')),
  bg: hex(C.bg, 'FFFFFF'), surface: hex(C.surface, 'FFFFFF'), text: hex(C.text, '111111'), muted: hex(C.muted, '666666'),
  border: hex(C.border, 'DDDDDD'), hero: hex(C.hero, 'EEF3F8'), heroHeading: hex(C.heroHeading, hex(C.primary, '1F4E79')),
};
const lum = (h) => { const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const onColor = (bg) => (lum(bg) > 0.4 ? col.text : 'FFFFFF');
const F = T.fonts || {};
const font = { body: F.body || 'Calibri', heading: F.heading || F.body || 'Calibri' };
// PowerPoint addresses weights through family names. Light/SemiBold exist for Google fonts such as Montserrat; plain family otherwise.
const face = (family, weight) => (+weight <= 300 ? `${family} Light` : +weight === 600 ? `${family} SemiBold` : +weight >= 700 ? `${family} ${+weight >= 800 ? 'ExtraBold' : ''}`.trim() : family);
const bodyFace = face(font.body, F.bodyWeight || 400), headFace = face(font.heading, F.headingWeight || 700);
const cards = (T.surfaces || []).filter((s) => s.kind === 'card' && hex(s.bg, null)).slice(0, 3);
while (cards.length < 3) cards.push({ bg: [col.accent, col.hero, col.surface][cards.length], fg: col.primary, heading: col.primary });
const cardPx = parseFloat((cards[0].radius || '12px')) || 12;

// logo: svg → light/dark variants by recolouring fills; fall back to text when missing
let logoDark = null, logoLight = null, logoRatio = 5;
const logoFile = T.logo && path.join(ds, T.logo);
if (logoFile && fs.existsSync(logoFile) && /\.svg$/i.test(logoFile)) {
  const svg = fs.readFileSync(logoFile, 'utf8');
  const vb = svg.match(/viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/); if (vb) logoRatio = +vb[1] / +vb[2];
  const recolor = (c) => svg.replace(/style="color:[^"]*"/g, '').replace(/fill="(?!none)[^"]*"/g, `fill="#${c}"`).replace(/stroke="(?!none)[^"]*"/g, `stroke="#${c}"`);
  // PNG (rendered by headless Chrome, transparent, 4x) works in every viewer; SVG is the fallback when no Chrome is found.
  const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
  const enc = (s) => {
    if (chrome) try {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pptlogo-')), w = 1200, h = Math.round(w / logoRatio);
      fs.writeFileSync(path.join(dir, 'l.html'), `<body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}" width="${w}" height="${h}">`);
      execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', `--window-size=${w},${h}`, `--screenshot=${path.join(dir, 'l.png')}`, 'file://' + path.join(dir, 'l.html')], { stdio: 'ignore', timeout: 30000 });
      return 'data:image/png;base64,' + fs.readFileSync(path.join(dir, 'l.png')).toString('base64');
    } catch { /* fall through to svg */ }
    return 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64');
  };
  logoDark = enc(recolor(col.secondary)); logoLight = enc(recolor('FFFFFF'));
} else if (logoFile && fs.existsSync(logoFile)) {
  const ext = path.extname(logoFile).slice(1).replace('jpg', 'jpeg'); const d = 'data:image/' + ext + ';base64,' + fs.readFileSync(logoFile).toString('base64');
  logoDark = logoLight = d;
}
const addLogo = (objs, light, x, y, h) => {
  const src = light ? logoLight : logoDark;
  if (src) objs.push({ image: { data: src, x, y, w: h * logoRatio, h } });
  else objs.push({ text: { text: T.name || '', options: { x, y, w: 3, h, fontFace: headFace, fontSize: 16, bold: true, color: light ? 'FFFFFF' : col.secondary } } });
};

// ---------- master slides ----------
const W = 13.333, H = 7.5, M = 0.7;
const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE';
pptx.title = `${T.name || 'Design system'} template`; pptx.company = T.name || '';
pptx.theme = { headFontFace: font.heading, bodyFontFace: font.body };
const ph = (name, type, x, y, w, h, o = {}, text = '') => ({ placeholder: { options: { name, type, x, y, w, h, margin: 0, valign: 'top', ...o }, text } });
const heading = (color, size = 32) => ({ fontFace: headFace, fontSize: size, color, bold: false, align: 'left' });
const body = (color, size = 18) => ({ fontFace: bodyFace, fontSize: size, color, align: 'left', lineSpacingMultiple: 1.2 });
const footer = (objs, dark = false) => {
  objs.push({ line: { x: M, y: H - 0.6, w: W - 2 * M, h: 0, line: { color: dark ? col.extra2 : col.border, width: 0.75 } } });
  addLogo(objs, dark, M, H - 0.5, 0.26);
  objs.push(ph('footer', 'body', W / 2 - 2, H - 0.5, 4, 0.3, { align: 'center', valign: 'middle', fontFace: bodyFace, fontSize: 10, color: dark ? 'FFFFFF' : col.muted }, T.name || ''));
};
const slideNo = (dark) => ({ text: { text: '', options: { x: W - M - 1, y: H - 0.5, w: 1, h: 0.3, align: 'right', fontFace: bodyFace, fontSize: 10, color: dark ? 'FFFFFF' : col.muted } } });

// Title
{
  const o = []; addLogo(o, true, M, 0.7, 0.5);
  o.push({ rect: { x: 0, y: H - 0.18, w: W, h: 0.18, fill: { color: col.extra1 } } });
  o.push({ rect: { x: M, y: 2.55, w: 0.9, h: 0.08, fill: { color: col.accent } } });
  o.push(ph('title', 'title', M, 2.85, 9.5, 1.9, { ...heading('FFFFFF', 48), valign: 'top' }, 'Presentation title'));
  o.push(ph('subtitle', 'body', M, 4.9, 9.5, 0.9, { ...body(col.extra1, 22) }, 'Subtitle or speaker'));
  pptx.defineSlideMaster({ title: 'TITLE', background: { color: col.secondary }, objects: o });
}
// Section
{
  const o = []; footer(o); o.push(slideNo(false));
  o.push({ rect: { x: 0, y: 0, w: 0.35, h: H, fill: { color: col.primary } } });
  o.push(ph('title', 'title', 1.4, 2.6, 10.5, 1.5, { ...heading(col.heroHeading, 44), valign: 'bottom' }, 'Section title'));
  o.push(ph('body', 'body', 1.4, 4.3, 10.5, 1.2, { ...body(col.primary, 20) }, 'Short description of the section'));
  pptx.defineSlideMaster({ title: 'SECTION', background: { color: col.hero }, objects: o, slideNumber: { x: W - M - 1, y: H - 0.5, w: 1, h: 0.3, align: 'right', fontFace: bodyFace, fontSize: 10, color: col.muted } });
}
// Title + Content
{
  const o = []; footer(o);
  o.push({ rect: { x: M, y: 0.55, w: 0.6, h: 0.07, fill: { color: col.extra1 } } });
  o.push(ph('title', 'title', M, 0.8, W - 2 * M, 1.0, { ...heading(col.primary, 32), valign: 'middle' }, 'Slide title'));
  o.push(ph('body', 'body', M, 2.0, W - 2 * M, 4.3, { ...body(col.text, 20), bullet: true }, 'Click to add text'));
  pptx.defineSlideMaster({ title: 'TITLE_CONTENT', background: { color: col.bg }, objects: o, slideNumber: { x: W - M - 1, y: H - 0.5, w: 1, h: 0.3, align: 'right', fontFace: bodyFace, fontSize: 10, color: col.muted } });
}
// Two columns
{
  const o = []; footer(o); const cw = (W - 2 * M - 0.5) / 2;
  o.push({ rect: { x: M, y: 0.55, w: 0.6, h: 0.07, fill: { color: col.extra1 } } });
  o.push(ph('title', 'title', M, 0.8, W - 2 * M, 1.0, { ...heading(col.primary, 32), valign: 'middle' }, 'Slide title'));
  o.push(ph('left', 'body', M, 2.0, cw, 4.3, { ...body(col.text, 18), bullet: true }, 'Left column'));
  o.push(ph('right', 'body', M + cw + 0.5, 2.0, cw, 4.3, { ...body(col.text, 18), bullet: true }, 'Right column'));
  pptx.defineSlideMaster({ title: 'TWO_COLUMNS', background: { color: col.bg }, objects: o, slideNumber: { x: W - M - 1, y: H - 0.5, w: 1, h: 0.3, align: 'right', fontFace: bodyFace, fontSize: 10, color: col.muted } });
}
// Three cards (brand surfaces)
{
  const o = []; footer(o); const gap = 0.35, cw = (W - 2 * M - 2 * gap) / 3;
  o.push({ rect: { x: M, y: 0.55, w: 0.6, h: 0.07, fill: { color: col.extra1 } } });
  o.push(ph('title', 'title', M, 0.8, W - 2 * M, 1.0, { ...heading(col.primary, 32), valign: 'middle' }, 'Slide title'));
  cards.forEach((c, i) => {
    const x = M + i * (cw + gap), bg = hex(c.bg, col.hero), fg = hex(c.fg, onColor(bg)), hd = hex(c.heading, fg);
    o.push({ rect: { x, y: 2.0, w: cw, h: 4.3, fill: { color: bg }, rectRadius: Math.min(0.3, cardPx / 72), line: c.border && hex(c.border, null) ? { color: hex(c.border), width: 1 } : undefined } });
    o.push(ph(`card${i + 1}_title`, 'body', x + 0.3, 2.3, cw - 0.6, 0.8, { ...heading(hd, 22), valign: 'top' }, `Card ${i + 1} heading`));
    o.push(ph(`card${i + 1}_body`, 'body', x + 0.3, 3.2, cw - 0.6, 2.9, { ...body(fg, 16) }, 'Card text'));
  });
  pptx.defineSlideMaster({ title: 'THREE_CARDS', background: { color: col.bg }, objects: o, slideNumber: { x: W - M - 1, y: H - 0.5, w: 1, h: 0.3, align: 'right', fontFace: bodyFace, fontSize: 10, color: col.muted } });
}
// Closing
{
  const o = []; addLogo(o, true, M, 0.7, 0.5);
  o.push({ rect: { x: 0, y: H - 0.18, w: W, h: 0.18, fill: { color: col.extra1 } } });
  o.push(ph('title', 'title', M, 2.4, 9.5, 1.6, { ...heading('FFFFFF', 54), valign: 'bottom' }, 'Thank you'));
  o.push(ph('body', 'body', M, 4.3, 9.5, 1.6, { ...body(col.extra1, 20) }, 'Name · e-mail · phone · ' + (T.source || '').replace(/^https?:\/\//, '').replace(/\/$/, '')));
  pptx.defineSlideMaster({ title: 'CLOSING', background: { color: col.primary }, objects: o });
}

// ---------- sample slides ----------
// ---------- presentation from an outline (--content=outline.json) ----------
// [{layout:'title',title,subtitle} | {layout:'section',title,body} | {layout:'content',title,bullets:[str|{text,level:1}]}
//  | {layout:'two',title,left:[..],right:[..]} | {layout:'cards',title,cards:[{title,body}]} | {layout:'code',title,code,caption}
//  | {layout:'image',title,bullets,image:path,imageRatio:w/h}
//  | {layout:'closing',title,body}]  Every slide may have `notes` (speaker notes).
const bulletRuns = (items) => items.map((b, i) => { const o = typeof b === 'string' ? { text: b } : b; return { text: o.text, options: { bullet: o.level ? { indent: 24 } : true, indentLevel: o.level || 0, breakLine: i < items.length - 1 } }; });
if (contentArg) {
  const outline = JSON.parse(fs.readFileSync(path.resolve(contentArg), 'utf8'));
  for (const d of outline) {
    const L = { title: 'TITLE', section: 'SECTION', content: 'TITLE_CONTENT', two: 'TWO_COLUMNS', cards: 'THREE_CARDS', code: 'TITLE_CONTENT', image: 'TITLE_CONTENT', closing: 'CLOSING' }[d.layout];
    if (!L) throw new Error(`Unknown layout: ${d.layout}`);
    const a = pptx.addSlide({ masterName: L });
    a.addText(d.title || '', { placeholder: 'title' });
    if (d.layout === 'title') a.addText(d.subtitle || '', { placeholder: 'subtitle' });
    if (d.layout === 'section' || d.layout === 'closing') a.addText(d.body || '', { placeholder: 'body' });
    if (d.layout === 'content') a.addText(bulletRuns(d.bullets || []), { placeholder: 'body' });
    if (d.layout === 'image') {
      a.addText(bulletRuns(d.bullets || []), { placeholder: 'body', w: 6.5 });
      const ih = 5.3, iw = ih * (d.imageRatio || 0.7); // portrait picture on the right
      a.addImage({ path: path.resolve(d.image), x: W - M - iw, y: 1.9, w: iw, h: ih });
    }
    if (d.layout === 'two') { a.addText(bulletRuns(d.left || []), { placeholder: 'left' }); a.addText(bulletRuns(d.right || []), { placeholder: 'right' }); }
    if (d.layout === 'cards') (d.cards || []).slice(0, 3).forEach((c, i) => { a.addText(c.title, { placeholder: `card${i + 1}_title` }); a.addText(c.body, { placeholder: `card${i + 1}_body` }); });
    if (d.layout === 'code') {
      a.addShape(pptx.ShapeType.roundRect, { x: M, y: 2.0, w: W - 2 * M, h: d.caption ? 3.5 : 4.3, fill: { color: col.secondary }, line: { color: col.secondary }, rectRadius: 0.12 });
      a.addText(d.code, { x: M + 0.35, y: 2.2, w: W - 2 * M - 0.7, h: d.caption ? 3.1 : 3.9, fontFace: F.mono || 'Consolas', fontSize: 15, color: 'FFFFFF', valign: 'top', margin: 0 });
      if (d.caption) a.addText(d.caption, { x: M, y: 5.7, w: W - 2 * M, h: 0.6, fontFace: bodyFace, fontSize: 16, color: col.muted, margin: 0, valign: 'top' });
    }
    if (d.notes) a.addNotes(d.notes);
  }
}
if (!contentArg && !flags.has('--no-samples')) {
  const s = (layout) => pptx.addSlide({ masterName: layout });
  let a = s('TITLE'); a.addText('Presentation title', { placeholder: 'title' }); a.addText(T.tagline ? T.tagline.split(':')[0] : 'Subtitle', { placeholder: 'subtitle' });
  a = s('SECTION'); a.addText('Section title', { placeholder: 'title' }); a.addText('One sentence about what this part covers.', { placeholder: 'body' });
  a = s('TITLE_CONTENT'); a.addText('Title and content', { placeholder: 'title' });
  a.addText([{ text: 'Use the bullet placeholder for key points', options: { bullet: true, breakLine: true } }, { text: 'Keep each point short', options: { bullet: true, breakLine: true } }, { text: 'Sub-point', options: { bullet: { indent: 24 }, indentLevel: 1 } }], { placeholder: 'body' });
  a = s('TWO_COLUMNS'); a.addText('Two columns', { placeholder: 'title' });
  a.addText('Left column text', { placeholder: 'left', bullet: true }); a.addText('Right column text', { placeholder: 'right', bullet: true });
  a = s('THREE_CARDS'); a.addText('Three cards', { placeholder: 'title' });
  cards.forEach((_, i) => { a.addText(['First', 'Second', 'Third'][i] + ' point', { placeholder: `card${i + 1}_title` }); a.addText('Short supporting text for this card.', { placeholder: `card${i + 1}_body` }); });
  // palette slide: shows the brand colours with their hex codes
  a = s('TITLE_CONTENT'); a.addText('Colour palette', { placeholder: 'title' });
  const sw = [['Primary', col.primary], ['Secondary', col.secondary], ['Accent', col.accent], ['Extra 1', col.extra1], ['Extra 2', col.extra2], ['Hero', col.hero]];
  const bw = (W - 2 * M - 5 * 0.2) / 6;
  sw.forEach(([n, c], i) => { const x = M + i * (bw + 0.2); a.addShape(pptx.ShapeType.roundRect, { x, y: 2.2, w: bw, h: 2.2, fill: { color: c }, line: { color: col.border, width: 0.75 }, rectRadius: 0.1 }); a.addText(`${n}\n#${c}`, { x, y: 4.5, w: bw, h: 0.7, fontFace: bodyFace, fontSize: 12, color: col.text, valign: 'top', margin: 0 }); });
  a.addText(`Fonts: ${font.heading} (headings), ${font.body} (body)`, { x: M, y: 5.5, w: W - 2 * M, h: 0.4, fontFace: bodyFace, fontSize: 14, color: col.muted, margin: 0 });
  a = s('CLOSING'); a.addText('Thank you', { placeholder: 'title' }); a.addText('Name · e-mail · phone', { placeholder: 'body' });
}

// ---------- write + patch theme colours ----------
const buf = await pptx.write({ outputType: 'nodebuffer' });
const zip = await JSZip.loadAsync(buf);
const themeFiles = Object.keys(zip.files).filter((f) => /^ppt\/theme\/theme\d+\.xml$/.test(f));
const slots = { dk2: col.secondary, lt2: col.hero, accent1: col.primary, accent2: col.accent, accent3: col.extra1, accent4: col.extra2, accent5: col.secondary, accent6: col.muted, hlink: col.primary, folHlink: col.extra2 };
for (const f of themeFiles) {
  let x = await zip.file(f).async('string');
  for (const [k, v] of Object.entries(slots)) x = x.replace(new RegExp(`<a:${k}>[\\s\\S]*?</a:${k}>`), `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`);
  x = x.replace(/(<a:clrScheme name=")[^"]*"/, `$1${(T.name || 'Brand').replace(/"/g, '')}"`);
  zip.file(f, x);
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log(`OK ${out}`);
console.log(`fonts: ${headFace} / ${bodyFace}; colours: ${Object.entries(col).slice(0, 6).map(([k, v]) => `${k} #${v}`).join(', ')}`);
if (!logoDark) console.log('note: no logo found, used the name as text');
