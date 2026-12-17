#!/usr/bin/env node
// Usage: node scaffold.mjs <design-system-folder> <out-folder> [--install] [--force]
// Copies the tested Rust/WebAssembly (Yew) template and fills it with the design system's brand:
//  - splits the design system's own CSS into the matching component/style files (identical look, radius, surfaces)
//  - writes src/design.config.json (colours, fonts, shape, menu labels, surfaces, table + i18n settings, all CSS vars)
//  - copies the logo(s) to public/, sets title and crate name
//  --install: installs the pinned Rust toolchain (rust-toolchain.toml), trunk and wasm-bindgen-test-runner, fetches crates
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
const sh = (cmd, cwd) => { try { return execSync(cmd, { cwd, stdio: 'pipe', encoding: 'utf8' }).trim(); } catch { return ''; } };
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
  fs.cpSync(TEMPLATE, out, { recursive: true, filter: (s) => !/(^|[\\/])(target|dist)([\\/]|$)|_check-[\w-]+\.png$/.test(path.relative(TEMPLATE, s)) || path.relative(TEMPLATE, s) === '' });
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
const C = 'src/components';
const MAP = [
  [/^Base components/, 'src/styles/global.css'], [/^Header/, `${C}/header/header.css`], [/^Page navigation/, `${C}/header/header.css`],
  [/^Showcase layout/, 'src/styles/layout.css'], [/^Grid demo/, `${C}/grid/grid.css`], [/^Colours/, `${C}/colors/colors.css`],
  [/^Fonts/, `${C}/typography/typography.css`], [/^Buttons/, `${C}/buttons/buttons.css`], [/^Panels/, `${C}/panels/panels.css`],
  [/^Tabs/, `${C}/tabs/tabs.css`], [/^Forms/, `${C}/forms/forms.css`], [/^Tables/, `${C}/table/table.css`], [/^Board/, `${C}/board/board.css`],
  [/^Modals/, `${C}/modal/modal.css`], [/^Spinner/, `${C}/spinner/spinner.css`], [/^Media/, `${C}/media/media.css`],
  [/^Dashboard/, `${C}/dashboard/dashboard.css`], [/^Footer/, `${C}/footer/footer.css`], [/^Site surfaces|^site surfaces/, 'src/styles/surfaces.css'],
  [/^theme\.css/, 'src/styles/theme.css'],
];
const files = Object.fromEntries([...new Set(MAP.map((m) => m[1])), 'src/styles/layout.css', `${C}/icon/icon.css`].map((f) => [f, '']));
const markers = [...css.matchAll(/\/\* ===== (.+?) =====? ?\*\/|\/\* (site surfaces) \*\//g)].map((m) => ({ i: m.index, name: (m[1] || m[2]).trim() }));
const head = css.slice(0, markers[0]?.i ?? css.length); // design tokens (:root) + generated grid
files['src/styles/global.css'] = `/* Generated from ${path.basename(ds)}/index.html by scaffold.mjs: design tokens + grid + base. Colours are re-applied at runtime from design.config.json. */\n${head}\n`;
markers.forEach((m, k) => {
  const text = css.slice(m.i, markers[k + 1]?.i ?? css.length);
  const target = (MAP.find(([re]) => re.test(m.name)) || [null, 'src/styles/global.css'])[1];
  files[target] += text + '\n';
});
files[`${C}/icon/icon.css`] = '.icon-sprite{position:absolute;width:0;height:0;overflow:hidden}\n';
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

// ---------- 5. index.html, Cargo.toml, README ----------
const idx = path.join(out, 'index.html');
fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace(/<title>.*<\/title>/, `<title>${name} Design System</title>`).replace(/data-indicator="\w+"/, `data-indicator="${indicator}"`));
if (!intoTemplate) {
  const crate = `${(T.slug || path.basename(ds)).toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/^[^a-z]+/, '') || 'brand'}-design-system-yew`;
  const cargo = path.join(out, 'Cargo.toml');
  fs.writeFileSync(cargo, fs.readFileSync(cargo, 'utf8').replace(/^name = "design-system-yew"$/m, `name = "${crate}"`));
  const lock = path.join(out, 'Cargo.lock');
  if (fs.existsSync(lock)) fs.writeFileSync(lock, fs.readFileSync(lock, 'utf8').replace(/^name = "design-system-yew"$/m, `name = "${crate}"`));
  fs.writeFileSync(path.join(out, 'README.md'), `# ${name} design system (Rust + WebAssembly + Yew)\n\nGenerated from \`${path.relative(process.cwd(), ds) || ds}\` by the rustwasm-from-design skill.\n\n- \`trunk serve --open\` – start (http://localhost:8080)\n- \`cargo test\` – unit + render tests (wasm-bindgen-test in Node)\n- \`trunk build --release\` – type-check and build to \`dist/\`\n\nThe Rust version is pinned in \`rust-toolchain.toml\` (rustup installs it on first use). Tests need \`wasm-bindgen-test-runner\` with the same version as \`wasm-bindgen\` in Cargo.lock:\n\`cargo install wasm-bindgen-cli --version <version> --locked\`.\n\nChange colours, fonts, corner radius, table page sizes and languages in **src/design.config.json**.\nTexts: \`src/i18n/locales/*.json\` (shared) and \`src/pages/<page>/{nb,nn,en}.json\` (per page).\n`);
}
console.log(`SCAFFOLDED ${out}\n  brand ${name} | primary ${config.colors.primary} | fonts ${[...new Set([config.fonts.body, config.fonts.heading])].join(' + ')} | radius ${config.shape.radius} | btn ${config.shape.btnRadius} | surfaces ${surfaces.length} | logo ${config.brand.logo || 'wordmark'}`);
console.log(`  css: ${Object.entries(files).filter(([, t]) => t.length > 80).length} files from the design system`);

// ---------- 6. install ----------
if (flags.has('--install') && !intoTemplate) {
  const t0 = Date.now();
  const run = (cmd) => { console.log(`  $ ${cmd}`); execSync(cmd, { cwd: out, stdio: 'inherit' }); };
  const channel = (fs.readFileSync(path.join(out, 'rust-toolchain.toml'), 'utf8').match(/channel\s*=\s*"([^"]+)"/) || [])[1];
  if (!sh('rustup --version')) { console.error('rustup is missing: install Rust from https://rustup.rs first'); process.exit(1); }
  if (channel) run(`rustup toolchain install ${channel} --no-self-update --profile minimal --component clippy,rustfmt --target wasm32-unknown-unknown`);
  run('cargo fetch');
  if (!sh('trunk --version')) run('cargo install trunk --locked');
  const wb = (fs.readFileSync(path.join(out, 'Cargo.lock'), 'utf8').match(/name = "wasm-bindgen"\nversion = "([^"]+)"/) || [])[1];
  if (wb && !sh('wasm-bindgen-test-runner --version').endsWith(wb)) run(`cargo install wasm-bindgen-cli --version ${wb} --locked`);
  console.log(`INSTALLED in ${((Date.now() - t0) / 1000).toFixed(0)} s (rust ${channel}, ${sh('trunk --version')}, wasm-bindgen ${wb})`);
}
