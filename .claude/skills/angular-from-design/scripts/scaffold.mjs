#!/usr/bin/env node
// Usage: node scaffold.mjs <design-system-folder> <out-folder> [--install] [--force]
// Copies the tested Angular template and fills it with the design system's brand:
//  - splits the design system's own CSS into the matching component/style files (identical look, radius, surfaces)
//  - writes src/design.config.json (colours, fonts, shape, menu labels, surfaces, table + i18n settings, all CSS vars)
//  - copies the logo(s) to public/, sets title and package name
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE = path.join(here, '..', 'template');
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--'))), [dsArg, outArg] = args.filter((a) => !a.startsWith('--'));
if (!dsArg || !outArg) { console.error('Usage: node scaffold.mjs <design-system-folder> <out-folder> [--install] [--force]'); process.exit(1); }
const ds = path.resolve(dsArg), out = path.resolve(outArg);
const intoTemplate = path.resolve(out) === path.resolve(TEMPLATE);
const htmlFile = path.join(ds, 'index.html');
if (!fs.existsSync(htmlFile)) { console.error(`No index.html in ${ds}`); process.exit(1); }

// ---------- 1. copy template ----------
if (!intoTemplate) {
  if (fs.existsSync(out) && fs.readdirSync(out).length && !flags.has('--force')) { console.error(`${out} is not empty (use --force)`); process.exit(1); }
  fs.cpSync(TEMPLATE, out, { recursive: true, filter: (s) => !/(^|[\\/])(node_modules|dist|coverage|\.angular|out-tsc)([\\/]|$)|_check-[\w-]+\.png$/.test(path.relative(TEMPLATE, s)) || path.relative(TEMPLATE, s) === '' });
}

// ---------- 2. read the design system ----------
const html = fs.readFileSync(htmlFile, 'utf8');
const tokens = fs.existsSync(path.join(ds, 'tokens.json')) ? JSON.parse(fs.readFileSync(path.join(ds, 'tokens.json'), 'utf8')) : {};
const extract = fs.existsSync(path.join(ds, 'extract.json')) ? JSON.parse(fs.readFileSync(path.join(ds, 'extract.json'), 'utf8')) : {};
const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
const rootBlock = (css.match(/:root\{([\s\S]*?)\n\}/) || [])[1] || '';
const vars = Object.fromEntries([...rootBlock.matchAll(/(--[\w-]+):([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const indicator = (html.match(/<body[^>]*data-indicator="(\w+)"/) || [])[1] || tokens.header?.indicator || 'bar';
const fontsHref = (html.match(/href="(https:\/\/fonts\.googleapis\.com\/css\?[^"]+)"/) || [])[1] || '';

// ---------- 3. split CSS into component files ----------
const MAP = [
  [/^Base components/, 'src/styles/global.css'], [/^Header/, 'src/app/components/header/header.css'], [/^Page navigation/, 'src/app/components/header/header.css'],
  [/^Showcase layout/, 'src/styles/layout.css'], [/^Grid demo/, 'src/app/components/grid/grid.css'], [/^Colours/, 'src/app/components/colors/colors.css'],
  [/^Fonts/, 'src/app/components/typography/typography.css'], [/^Buttons/, 'src/app/components/buttons/buttons.css'], [/^Panels/, 'src/app/components/panels/panels.css'],
  [/^Tabs/, 'src/app/components/tabs/tabs.css'], [/^Forms/, 'src/app/components/forms/forms.css'], [/^Tables/, 'src/app/components/table/table.css'], [/^Board/, 'src/app/components/board/board.css'],
  [/^Modals/, 'src/app/components/modal/modal.css'], [/^Spinner/, 'src/app/components/spinner/spinner.css'], [/^Media/, 'src/app/components/media/media.css'],
  [/^Dashboard/, 'src/app/components/dashboard/dashboard.css'], [/^Footer/, 'src/app/components/footer/footer.css'], [/^Site surfaces|^site surfaces/, 'src/styles/surfaces.css'],
  [/^theme\.css/, 'src/styles/theme.css'],
];
const files = Object.fromEntries([...new Set(MAP.map((m) => m[1])), 'src/styles/layout.css', 'src/app/components/icon/icon.css'].map((f) => [f, '']));
const markers = [...css.matchAll(/\/\* ===== (.+?) =====? ?\*\/|\/\* (site surfaces) \*\//g)].map((m) => ({ i: m.index, name: (m[1] || m[2]).trim() }));
const head = css.slice(0, markers[0]?.i ?? css.length); // design tokens (:root) + generated grid
files['src/styles/global.css'] = `/* Generated from ${path.basename(ds)}/index.html by scaffold.mjs: design tokens + grid + base. Colours are re-applied at runtime from design.config.json. */\n${head}\n`;
markers.forEach((m, k) => {
  const text = css.slice(m.i, markers[k + 1]?.i ?? css.length);
  const target = (MAP.find(([re]) => re.test(m.name)) || [null, 'src/styles/global.css'])[1];
  files[target] += text + '\n';
});
files['src/app/components/icon/icon.css'] = '.icon-sprite{position:absolute;width:0;height:0;overflow:hidden}\n';
if (!files['src/styles/theme.css']) files['src/styles/theme.css'] = '/* Brand-specific overrides (from the design system theme.css). Empty for this brand. */\n';
for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), text || `/* no ${path.basename(f, '.css')} rules in this design system */\n`); }

// ---------- 4. design.config.json ----------
const first = (s) => (s || '').split(',')[0].replace(/['"]/g, '').trim() || null;
const val = (k, fb) => (vars[k] && /^#|^rgb/.test(vars[k]) ? vars[k] : fb);
const T = tokens, TC = T.colors || {};
const weights = {};
for (const m of fontsHref.replace(/&amp;/g, '&').split('family=')[1]?.split('&')[0].split('|') || []) {
  const [fam, w = ''] = decodeURIComponent(m.replace(/\+/g, ' ')).split(':');
  weights[fam] = [...new Set(w.split(',').filter((x) => /^\d+$/.test(x)).map(Number))];
}
for (const [f, g] of Object.entries(extract.gfonts || {})) if (g?.ok && g.weights?.length) weights[f] = g.weights;
const radiusRaw = T.shape?.radius || ((vars['--radius'] || '').match(/min\(([^,]+),/) || [])[1] || '8px';
const surfaces = (T.surfaces || []).filter((x) => x && (x.bg || x.gradient)).map((x, i) => ({ kind: x.kind || 'card', label: x.label || null, className: `surface-${i + 1}`, bg: x.gradient ? 'gradient' : x.bg, fg: x.fg || '' }));
const footerOnDark = /class="brand logo-on-dark"/.test(html);
const logos = {};
for (const key of ['logo', 'logoFooter']) {
  const f = T[key]; if (!f || !fs.existsSync(path.join(ds, f))) continue;
  fs.mkdirSync(path.join(out, 'public'), { recursive: true });
  fs.copyFileSync(path.join(ds, f), path.join(out, 'public', f)); logos[key] = f;
}
const name = T.name || (html.match(/<title>(.*?) Design System<\/title>/) || [])[1] || path.basename(ds);
const config = {
  brand: { name, slug: T.slug || path.basename(ds), tagline: T.tagline || '', source: T.source || null, logo: logos.logo || null, logoFooter: logos.logoFooter || null, footerLogoOnDark: footerOnDark },
  colors: Object.fromEntries(['primary', 'secondary', 'accent', 'extra1', 'extra2', 'success', 'warning', 'danger', 'info', 'bg', 'surface', 'text', 'muted', 'border']
    .map((k) => [k, val(`--${k}`, TC[k] || '#888888')])),
  fonts: {
    body: T.fonts?.body || first(vars['--font-body']) || 'Inter', heading: T.fonts?.heading || first(vars['--font-heading']) || 'Inter', nav: T.fonts?.nav || first(vars['--font-nav']) || 'Inter',
    mono: T.fonts?.mono || first(vars['--font-mono']) || 'JetBrains Mono', accent: T.fonts?.accent || null,
    bodyWeight: Number(vars['--body-weight'] || T.fonts?.bodyWeight || 400), headingWeight: Number(vars['--heading-weight'] || T.fonts?.headingWeight || 700),
    note: T.fonts?.note || '', weights,
  },
  shape: { radius: radiusRaw, radiusLg: T.shape?.radiusLg || `calc(${radiusRaw} * 1.5)`, btnRadius: vars['--btn-radius'] || T.shape?.btnRadius || '6px', inputRadius: vars['--input-radius'] || T.shape?.inputRadius || '6px' },
  header: { indicator },
  nav: (T.nav || []).map((n) => ({ label: n.label, ...(n.children?.length ? { children: n.children } : {}) })),
  surfaces,
  sources: T.sources || {},
  table: { pageSizes: [10, 50, 100], defaultPageSize: 10, demoRows: 10000 },
  i18n: { defaultLanguage: 'nb', languages: ['nb', 'nn', 'en'] },
  vars,
};
fs.writeFileSync(path.join(out, 'src/design.config.json'), JSON.stringify(config, null, 2) + '\n');

// ---------- 5. index.html, package.json, README ----------
const idx = path.join(out, 'src/index.html');
fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace(/<title>.*<\/title>/, `<title>${name} Design System</title>`).replace(/data-indicator="\w+"/, `data-indicator="${indicator}"`));
if (!intoTemplate) {
  const pkg = JSON.parse(fs.readFileSync(path.join(out, 'package.json'), 'utf8'));
  pkg.name = `${(T.slug || path.basename(ds)).toLowerCase().replace(/[^a-z0-9-]/g, '-')}-design-system-angular`;
  fs.writeFileSync(path.join(out, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  fs.writeFileSync(path.join(out, 'README.md'), `# ${name} design system (Angular)\n\nGenerated from \`${path.relative(process.cwd(), ds) || ds}\` by the angular-from-design skill.\n\n- \`npm start\` – dev server (ng serve, http://localhost:4200)\n- \`npm test\` – unit tests (ng test, Vitest)\n- \`npm run build\` – type-check and build to dist/\n\nChange colours, fonts, corner radius, table page sizes and languages in **src/design.config.json**.\nTexts: \`src/app/i18n/locales/*.json\` (shared) and \`src/app/pages/<page>/{nb,nn,en}.json\` (per page).\n`);
}
console.log(`SCAFFOLDED ${out}\n  brand ${name} | primary ${config.colors.primary} | fonts ${[...new Set([config.fonts.body, config.fonts.heading])].join(' + ')} | radius ${config.shape.radius} | btn ${config.shape.btnRadius} | surfaces ${surfaces.length} | logo ${config.brand.logo || 'wordmark'}`);
console.log(`  css: ${Object.entries(files).filter(([, t]) => t.length > 80).length} files from the design system`);

// ---------- 6. install ----------
if (flags.has('--install') && !intoTemplate) {
  const t0 = Date.now();
  execSync('npm ci --prefer-offline --no-audit --no-fund', { cwd: out, stdio: 'inherit' });
  console.log(`INSTALLED in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
