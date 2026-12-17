#!/usr/bin/env node
// Usage: node verify.mjs <app-folder> [--skip-tests] [--skip-build] [--docker]
// Needs the local .NET 10 SDK (recommended). Only with --docker it builds, tests and publishes in the official
// mcr.microsoft.com/dotnet/sdk image instead; build output then stays in a Docker volume. Chrome always runs on the host.
// 1. dotnet build (C# + every .razor file, warnings are errors), 2. dotnet test (xUnit + bUnit),
// 3. dotnet publish to dist/ (trimmed WebAssembly), serves dist/wwwroot and drives headless Chrome/Edge:
// every route via the Blazor router (no reloads), theme colour, active menu, raw text keys, table (10,000 rows, Norwegian sorting, search),
// language switch without reload, form validation + drafts, dual list, board (swimlanes, keyboard move, lane collapse), modal + toast, tabs keyboard, mobile menu, overflow, console errors, screenshots.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { launch, sleep } from './lib/cdp.mjs';

const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const app = path.resolve(args.find((a) => !a.startsWith('--')) || '.');
const src = path.join(app, 'src');
const ok = [], fail = [];
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
const sh = (cmd) => { try { return { ok: true, out: execSync(cmd, { cwd: app, stdio: 'pipe', encoding: 'utf8', maxBuffer: 64 << 20 }) }; } catch (e) { return { ok: false, out: `${e.stdout || ''}${e.stderr || ''}` }; } };

// .NET: local SDK, or the official SDK image when the local one is missing/too old
const tfm = (fs.readFileSync(path.join(src, 'DesignSystem.csproj'), 'utf8').match(/<TargetFramework>([^<]+)</) || [])[1] || 'net10.0';
const major = Number(tfm.replace(/^net/, '').split('.')[0]);
const localOk = sh('dotnet --list-sdks').out?.split('\n').some((l) => Number(l.split('.')[0]) === major);
const docker = flags.has('--docker');
if (!docker && !localOk) { console.log(`FAIL: no .NET ${major} SDK found. Install the .NET ${major} SDK: https://dotnet.microsoft.com/download/dotnet/${major}.0 (macOS/Linux script: curl -sSL https://dot.net/v1/dotnet-install.sh | bash -s -- --channel ${major}.0; Windows: winget install Microsoft.DotNet.SDK.${major}). Or rerun with --docker to use the mcr.microsoft.com/dotnet/sdk:${major}.0 image.`); process.exit(1); }
const image = `mcr.microsoft.com/dotnet/sdk:${major}.0`;
const volume = `blazor-verify-${path.basename(app).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
const dockerArgs = ['-v', `${app}:/w`, '-v', `${volume}:/artifacts`, '-w', '/w', '-e', 'UseArtifactsOutput=true', '-e', 'ArtifactsPath=/artifacts',
  '-e', 'NUGET_PACKAGES=/artifacts/nuget', '-e', 'DOTNET_NOLOGO=1', '-e', 'DOTNET_CLI_TELEMETRY_OPTOUT=1'];
const q = (a) => `'${a.replace(/'/g, `'\\''`)}'`;
const run = (cmd) => sh(docker ? `docker run --rm ${dockerArgs.map(q).join(' ')} ${image} ${cmd}` : cmd);
if (docker && !sh('docker info --format "{{.ServerVersion}}"').ok) { console.log(`FAIL: --docker needs a running Docker`); process.exit(1); }
if (docker) console.log(`using ${image} in Docker (build output in volume ${volume})`);
const report = () => {
  console.log(`PASS (${ok.length}): ${ok.join('; ')}`);
  console.log(fail.length ? `FAIL (${fail.length}):\n  ${fail.join('\n  ')}` : 'FAIL: none');
};
const errorLines = (out) => [...new Set(strip(out).split('\n').filter((l) => /error|warn/i.test(l)).map((l) => l.trim().replace(/\/artifacts\/obj\/.*?RazorSourceGenerator\//, '').replace(/ \[\/w\/.*\]$/, '')))].slice(0, 15).join('\n    ');

if (!flags.has('--skip-build')) {
  const t0 = Date.now(), b = run('dotnet build -c Release --nologo -v q');
  if (b.ok) ok.push(`build incl. Razor components${docker ? ' in Docker' : ''} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  else { fail.push('build failed:\n    ' + errorLines(b.out)); report(); process.exit(1); }
}
if (!flags.has('--skip-tests')) {
  const t = run('dotnet test -c Release --no-build --nologo');
  const out = strip(t.out);
  const sum = (out.match(/(Passed!|Failed!).*$/m) || [])[0]?.replace(/\s+/g, ' ').trim();
  (t.ok ? ok : fail).push(`unit tests: ${sum || (t.ok ? 'passed' : 'failed')}`);
  if (!t.ok) fail.push(out.split('\n').filter((l) => /\[FAIL\]|Assert|Expected|Actual|error/i.test(l)).slice(0, 14).map((l) => l.trim()).join('\n    '));
}
if (!flags.has('--skip-build')) {
  fs.rmSync(path.join(app, 'dist'), { recursive: true, force: true });
  const t0 = Date.now(), p = run(`dotnet publish src -c Release -o ${docker ? '/w/dist' : 'dist'} --nologo -v q`);
  if (p.ok) ok.push(`publish (trimmed WebAssembly) ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  else { fail.push('publish failed:\n    ' + errorLines(p.out)); report(); process.exit(1); }
}

const root = path.join(app, 'dist', 'wwwroot');
if (!fs.existsSync(path.join(root, 'index.html'))) { fail.push('no dist/wwwroot/index.html (publish first)'); report(); process.exit(1); }

// static server with SPA fallback (what any static host does for a Blazor WebAssembly app)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json',
  '.wasm': 'application/wasm', '.dat': 'application/octet-stream', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
    if (path.extname(p) && !p.endsWith('.html')) { res.writeHead(404); res.end(); return; }
    p = path.join(root, 'index.html');
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const config = JSON.parse(fs.readFileSync(path.join(src, 'design.config.json'), 'utf8'));
const routes = ['/', '/colors', '/typography', '/grid', '/buttons', '/tabs', '/forms', '/table', '/board', '/modals', '/spinner', '/panels', '/media', '/dashboard', '/header-footer'];

const page = await launch({ width: 1440, height: 900 });
const errors = [];
page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description?.split('\n')[0] || e.exceptionDetails.text));
page.on('Runtime.consoleAPICalled', (e) => e.type === 'error' && errors.push(e.args.map((a) => a.value ?? a.description).join(' ')));
page.on('Log.entryAdded', (e) => e.entry.level === 'error' && errors.push(`${e.entry.text} ${e.entry.url || ''}`));
await page.send('Log.enable');
const ev = (fn) => page.evaluate(`(${fn})()`);
const until = async (cond, ms = 8000) => { for (let i = 0; i < ms / 50; i++) { try { if (await page.evaluate(cond)) return true; } catch { /* booting */ } await sleep(50); } return false; };
// full page load, then wait until Blazor has rendered the page
const load = async (r) => { await page.goto(base + r, 100); return until(`!!document.querySelector('main h1, main h2')`, 20000); };
// client-side navigation through the Blazor router (no reload)
const nav = async (r, settle = 150) => {
  await page.evaluate(`Blazor.navigateTo(${JSON.stringify(r)})`);
  await until(`location.pathname === ${JSON.stringify(r)} && !!document.querySelector('main h1, main h2')`);
  await sleep(settle);
};

try {
  const t0 = Date.now();
  if (!await load('/')) throw new Error('the app did not render (see console errors)');
  ok.push(`app boots in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await page.evaluate('window.__spa = 1');

  const bad = [];
  for (const r of routes) {
    await nav(r);
    const res = await ev(`() => ({ h1: !!document.querySelector('main h1, main h2'), primary: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim().toUpperCase(),
      cur: !!document.querySelector('.main-nav [aria-current]') || location.pathname === '/', spa: window.__spa === 1,
      raw: (document.querySelector('main').innerText.match(/\\b(common|form|table|menu|dualList|board|app|actions)\\.[a-z]\\w+/g) || []).slice(0, 3) })`);
    if (!res.h1) bad.push(`${r}: no heading`);
    if (res.primary !== config.colors.primary.toUpperCase()) bad.push(`${r}: --primary ${res.primary} ≠ config ${config.colors.primary}`);
    if (!res.cur) bad.push(`${r}: no active menu item`);
    if (!res.spa) bad.push(`${r}: page reloaded`);
    if (res.raw.length) bad.push(`${r}: untranslated ${res.raw.join(', ')}`);
  }
  (bad.length ? fail : ok).push(bad.length ? 'routes: ' + bad.join('; ') : `${routes.length} routes render via the router with theme colour, active menu item, no raw text keys`);

  // table (deep link = full load): data fetched, range, Norwegian collation (Aa = Å, after Z: Arendal first, Ås last)
  await load('/table');
  await until(`document.querySelectorAll('.table-card tbody tr td[data-label]').length >= 10`, 5000);
  const tbl = await ev(`() => ({ rows: document.querySelectorAll('.table-card tbody tr').length, range: document.querySelector('.table-footer span')?.textContent || '' })`);
  (tbl.rows >= 10 && /10[\s  .,]?000/.test(tbl.range) ? ok : fail).push(`table: ${tbl.rows} rows on page, "${tbl.range}"`);
  const city = `() => document.querySelector('.table-card tbody tr td:nth-child(3)')?.textContent`;
  await page.evaluate(`document.querySelectorAll('.table-card thead .sort-btn')[2].click()`); await sleep(300);
  const asc = await ev(city);
  await page.evaluate(`document.querySelectorAll('.table-card thead .sort-btn')[2].click()`); await sleep(300);
  const desc = await ev(`() => ({ first: (${city})(), sort: document.querySelector('.table-card th[aria-sort=descending]') !== null })`);
  (asc === 'Arendal' && desc.first === 'Ås' && desc.sort ? ok : fail).push(`Norwegian sort: city ↑ "${asc}", ↓ "${desc.first}"`);
  await ev(`async () => { const i = document.querySelector('.table-toolbar input[type=search]'); i.value = 'Ørsta'; i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 400)); }`);
  const found = await ev(`() => { const rows = [...document.querySelectorAll('.table-card tbody tr')]; return rows.length > 0 && rows.every((tr) => tr.textContent.includes('Ørsta')); }`);
  (found ? ok : fail).push('table search filters in the store');
  await ev(`async () => { const i = document.querySelector('.table-toolbar input[type=search]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 200)); }`);

  // language switch without reload
  await page.evaluate('window.__spa = 2');
  const before = await ev(`() => document.querySelector('.main-nav .nav-link').textContent`);
  await ev(`async () => { const s = document.querySelector('.lang-switch select'); s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 300)); }`);
  const lang = await ev(`() => ({ after: document.querySelector('.main-nav .nav-link').textContent, lang: document.documentElement.lang, spa: window.__spa === 2,
    range: document.querySelector('.table-footer span')?.textContent || '' })`);
  (lang.after !== before && lang.lang === 'en' && lang.spa ? ok : fail).push(`language switch without reload: "${before}" → "${lang.after}" (lang=${lang.lang}${lang.spa ? '' : ', RELOADED'})`);
  await ev(`async () => { const s = document.querySelector('.lang-switch select'); s.value = '${config.i18n.defaultLanguage}'; s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 200)); }`);

  // forms: save disabled while invalid, translated errors while typing, draft kept after leaving the page
  await nav('/forms', 300);
  const form = await ev(`() => document.querySelector('main form [type=submit]')?.disabled`);
  (form === true ? ok : fail).push('form save disabled while invalid');
  await ev(`async () => { const i = document.querySelector('main form input[name=name]'); i.value = 'A'; i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 300)); }`);
  const live = await ev(`() => { const w = document.querySelector('main form input[name=name]').closest('.field'); return { invalid: w.classList.contains('is-invalid'), text: w.querySelector('.field-error')?.textContent || '', alert: !!document.querySelector('main form .form-alert') }; }`);
  (live.invalid && live.text && !/form\./.test(live.text) && live.alert ? ok : fail).push(`live validation: "${live.text}"`);
  await nav('/colors');
  await nav('/forms', 300);
  const kept = await ev(`() => document.querySelector('main form input[name=name]').value`);
  (kept === 'A' ? ok : fail).push(`form draft kept after leaving the page ("${kept}")`);

  // dual list: styled by the design system's CSS, moves an item
  const dl = await ev(`async () => { const w = document.querySelector('main form .dual-list'); if (!w) return { found: false };
    const styled = getComputedStyle(w).display === 'grid' && getComputedStyle(w.querySelector('.dl-pane')).borderStyle !== 'none';
    w.querySelector('.dl-a [role=option]').click(); await new Promise(r => setTimeout(r, 150)); w.querySelector('[data-dl=add]').click(); await new Promise(r => setTimeout(r, 200));
    return { found: true, styled, moved: w.querySelectorAll('.dl-b [role=option]').length }; }`);
  (dl.found && dl.styled && dl.moved === 1 ? ok : fail).push(`dual list ${!dl.found ? 'missing' : !dl.styled ? 'unstyled (no .dual-list CSS from the design system?)' : dl.moved === 1 ? 'moves items' : 'did not move the item'}`);

  // board: swimlanes styled by the design system's CSS, keyboard move (Space, ArrowRight, Space), lane collapse.
  // Blazor renders after each event asynchronously and focuses a moved card after the render, so give every step time.
  await nav('/board', 300);
  const bd = await ev(`async () => { const w = document.querySelector('main .board'); if (!w) return { found: false }; const tick = () => new Promise(r => setTimeout(r, 250));
    const k = (key) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    const lanes = w.querySelectorAll('.board-lane').length, styled = getComputedStyle(w.querySelector('.board-row')).display === 'grid';
    const cols = w.querySelectorAll('.board-col-head').length, c = w.querySelector('.board-cell .board-card'), id = c.dataset.id, from = c.closest('ul').getAttribute('aria-label');
    c.focus(); k(' '); await tick(); k('ArrowRight'); await tick(); const focused = document.activeElement?.dataset?.id === id; k(' '); await tick();
    const to = w.querySelector('.board-card[data-id="' + id + '"]')?.closest('ul').getAttribute('aria-label');
    const b = w.querySelector('.board-lane-head button'); b.click(); await tick(); const collapsed = b.getAttribute('aria-expanded') === 'false'; b.click(); await tick();
    return { found: true, lanes, styled, moved: from !== to, focused, collapsed, cols }; }`);
  (bd.found && bd.styled && bd.lanes >= 3 && bd.moved && bd.focused && bd.collapsed ? ok : fail).push(bd.found ? `board: ${bd.lanes} swimlanes, ${bd.cols} columns${bd.styled ? '' : ', UNSTYLED (no Board CSS from the design system?)'}${bd.moved ? ', keyboard move' : ', keyboard move FAILED'}${bd.focused ? ', focus follows the card' : ', focus LOST after the move'}${bd.collapsed ? ', lane collapses' : ', collapse FAILED'}` : 'board missing');

  // modal: opens, closes with a result, toasts it
  await nav('/modals', 200);
  const modal = await ev(`async () => { document.querySelector('[data-modal-open=dlg-okcancel]').click(); await new Promise(r => setTimeout(r, 250));
    const d = document.getElementById('dlg-okcancel'), opened = d.open; d.querySelector('.modal-footer [data-modal-close=ok]').click(); await new Promise(r => setTimeout(r, 300));
    return { opened, closed: !d.open, toast: document.querySelector('.toast-stack .toast')?.textContent || '' }; }`);
  (modal.opened && modal.closed && modal.toast.includes('ok') ? ok : fail).push(`modal opens, closes and toasts ("${modal.toast.trim()}")`);

  // tabs: keyboard
  await nav('/tabs', 200);
  const tabs = await ev(`async () => { const t = document.querySelector('[data-tabs] [role=tab][aria-selected=true]'); t.focus(); t.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await new Promise(r => setTimeout(r, 200)); const now = document.querySelector('[data-tabs] [role=tab][aria-selected=true]');
    return { moved: now !== t, focused: document.activeElement === now, panel: !document.getElementById(now.getAttribute('aria-controls')).hidden }; }`);
  (tabs.moved && tabs.panel && tabs.focused ? ok : fail).push('tabs: arrow keys switch tab, focus and panel');

  // dashboard charts render as SVG
  await nav('/dashboard', 200);
  const charts = await ev(`() => ({ bars: document.querySelectorAll('main svg.chart rect').length, svgNs: document.querySelector('main svg.chart rect')?.namespaceURI })`);
  (charts.bars > 10 && /svg/.test(charts.svgNs || '') ? ok : fail).push(`dashboard charts: ${charts.bars} bars`);

  await nav('/', 600);
  await page.screenshot(path.join(app, '_check-home.png'), { x: 0, y: 0, width: 1440, height: 900 });
  await nav('/panels', 600);
  await page.screenshot(path.join(app, '_check-panels.png'), { x: 0, y: 0, width: 1440, height: 900 });

  await page.viewport(390, 844, true);
  await nav('/forms', 400);
  const mob = await ev(`async () => { document.querySelector('.nav-toggle').click(); await new Promise(r => setTimeout(r, 250)); return { open: document.querySelector('#main-nav').classList.contains('open') || document.querySelector('.nav-toggle').getAttribute('aria-expanded') === 'true', overflow: document.documentElement.scrollWidth > innerWidth }; }`);
  (mob.open ? ok : fail).push('mobile hamburger opens');
  (mob.overflow ? fail : ok).push('no horizontal scroll at 390px');
} catch (e) {
  fail.push(`browser check crashed: ${e.message}`);
} finally { await page.close(); server.close(); }

const errs = [...new Set(errors)].filter((e) => !/favicon|net::ERR|Failed to load resource|fonts\.g|flower\.mp4/i.test(e));
if (errs.length) fail.push('console errors: ' + errs.slice(0, 5).join(' | '));
report();
console.log(`SCREENSHOTS ${path.join(app, '_check-home.png')} ${path.join(app, '_check-panels.png')}`);
process.exit(fail.length ? 1 : 0);
