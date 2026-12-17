#!/usr/bin/env node
// Usage: node verify.mjs <app-folder> [--skip-tests] [--skip-build] [--docker]
// Uses the local .NET SDK when it is new enough, otherwise (or with --docker) builds, tests and runs the app in the official
// mcr.microsoft.com/dotnet/sdk image; build output then stays in a Docker volume. Chrome always runs on the host.
// 1. dotnet build (compiles C# and every Razor view), 2. dotnet test (xUnit: units, tag helpers, every page in every language),
// 3. starts the built app on a free port and drives headless Chrome/Edge through every route:
// theme colour, active menu, table (10,000 rows, Norwegian sorting), language switch, live form validation + drafts,
// dual list, board (swimlanes, keyboard move, lane collapse), modal + toast, tabs keyboard, mobile menu, overflow, console errors, screenshots.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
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
const localOk = sh('dotnet --list-sdks').out?.split('\n').some((l) => Number(l.split('.')[0]) >= major);
const docker = flags.has('--docker') || !localOk;
const image = `mcr.microsoft.com/dotnet/sdk:${major}.0`;
const volume = `aspmvc-verify-${path.basename(app).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
const dockerArgs = ['-v', `${app}:/w`, '-v', `${volume}:/artifacts`, '-w', '/w', '-e', 'UseArtifactsOutput=true', '-e', 'ArtifactsPath=/artifacts',
  '-e', 'NUGET_PACKAGES=/artifacts/nuget', '-e', 'DOTNET_NOLOGO=1', '-e', 'DOTNET_CLI_TELEMETRY_OPTOUT=1'];
const q = (a) => `'${a.replace(/'/g, `'\\''`)}'`;
const run = (cmd) => sh(docker ? `docker run --rm ${dockerArgs.map(q).join(' ')} ${image} ${cmd}` : cmd);
if (docker && !sh('docker info --format "{{.ServerVersion}}"').ok) { console.log(`FAIL: no .NET ${major} SDK and Docker is not running`); process.exit(1); }
if (docker) console.log(`using ${image} in Docker (build output in volume ${volume})`);
const report = () => {
  console.log(`PASS (${ok.length}): ${ok.join('; ')}`);
  console.log(fail.length ? `FAIL (${fail.length}):\n  ${fail.join('\n  ')}` : 'FAIL: none');
};

if (!flags.has('--skip-build')) {
  const t0 = Date.now(), b = run('dotnet build -c Release --nologo -v q');
  if (b.ok) ok.push(`build incl. Razor views${docker ? ' in Docker' : ''} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  else { fail.push('build failed:\n    ' + [...new Set(strip(b.out).split('\n').filter((l) => /error/i.test(l)).map((l) => l.trim()))].slice(0, 15).join('\n    ')); report(); process.exit(1); }
}
if (!flags.has('--skip-tests')) {
  const t = run('dotnet test -c Release --no-build --nologo');
  const out = strip(t.out);
  const sum = (out.match(/(Passed!|Failed!).*$/m) || [])[0]?.replace(/\s+/g, ' ').trim();
  (t.ok ? ok : fail).push(`unit tests: ${sum || (t.ok ? 'passed' : 'failed')}`);
  if (!t.ok) fail.push(out.split('\n').filter((l) => /\[FAIL\]|Assert|Expected|Actual|error/i.test(l)).slice(0, 14).map((l) => l.trim()).join('\n    '));
}

const dll = path.join(src, 'bin', 'Release', tfm, 'DesignSystem.dll');
if (!docker && !fs.existsSync(dll)) { fail.push(`no ${path.relative(app, dll)} (build first)`); report(); process.exit(1); }

const port = await new Promise((r) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const base = `http://127.0.0.1:${port}`;
const container = `${volume}-app`;
if (docker) sh(`docker rm -f ${container}`);
const server = docker
  ? spawn('docker', ['run', '--rm', '--name', container, '-p', `127.0.0.1:${port}:8080`, ...dockerArgs, '-e', 'ASPNETCORE_ENVIRONMENT=Production', '-e', 'ASPNETCORE_URLS=http://0.0.0.0:8080',
    image, 'dotnet', '/artifacts/bin/DesignSystem/release/DesignSystem.dll', '--contentRoot', '/w/src'], { stdio: ['ignore', 'pipe', 'pipe'] })
  : spawn('dotnet', [dll, '--urls', base, '--contentRoot', src], { cwd: src, env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Production', DOTNET_NOLOGO: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
const stopServer = () => { server.kill(); if (docker) sh(`docker rm -f ${container}`); };
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
let up = false;
for (let i = 0; i < 150 && !up; i++) { try { up = (await fetch(base + '/')).ok; } catch { await sleep(200); } }
if (!up) { fail.push('app did not start:\n' + serverLog.slice(-1500)); stopServer(); report(); process.exit(1); }

const config = JSON.parse(fs.readFileSync(path.join(src, 'design.config.json'), 'utf8'));
const routes = ['/', '/colors', '/typography', '/grid', '/buttons', '/tabs', '/forms', '/table', '/board', '/modals', '/spinner', '/panels', '/media', '/dashboard', '/header-footer'];

const page = await launch({ width: 1440, height: 900 });
const errors = [];
page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description?.split('\n')[0] || e.exceptionDetails.text));
page.on('Runtime.consoleAPICalled', (e) => e.type === 'error' && errors.push(e.args.map((a) => a.value ?? a.description).join(' ')));
page.on('Log.entryAdded', (e) => e.entry.level === 'error' && errors.push(`${e.entry.text} ${e.entry.url || ''}`));
await page.send('Log.enable');
// An action that navigates (form submit): mark the page, act, then wait until a new document has loaded.
const navigate = async (action, settle = 400) => {
  await page.evaluate('window.__old = 1');
  await page.evaluate(action);
  for (let i = 0; i < 100; i++) { await sleep(100); try { if (await page.evaluate('!window.__old && document.readyState === "complete"')) break; } catch { /* navigating */ } }
  await sleep(settle);
};
const ev = (fn) => page.evaluate(`(${fn})()`);

try {
  const bad = [];
  for (const r of routes) {
    await page.goto(base + r, 250);
    const res = await ev(`() => ({ h1: !!document.querySelector('main h1, main h2'), primary: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim().toUpperCase(),
      cur: !!document.querySelector('.main-nav [aria-current]') || location.pathname === '/', raw: (document.querySelector('main').innerText.match(/\\b(common|form|table|menu|dualList|app|board)\\.[a-z]\\w+/g) || []).slice(0, 3) })`);
    if (!res.h1) bad.push(`${r}: no heading`);
    if (res.primary !== config.colors.primary.toUpperCase()) bad.push(`${r}: --primary ${res.primary} ≠ config ${config.colors.primary}`);
    if (!res.cur) bad.push(`${r}: no active menu item`);
    if (res.raw.length) bad.push(`${r}: untranslated ${res.raw.join(', ')}`);
  }
  (bad.length ? fail : ok).push(bad.length ? 'routes: ' + bad.join('; ') : `${routes.length} routes render with theme colour, active menu item, no raw text keys`);

  // table: data, range, Norwegian collation (Aa = Å, after Z: Arendal is first, Ås is last)
  await page.goto(base + '/table?sort=city:asc', 300);
  const tbl = await ev(`() => ({ rows: document.querySelectorAll('.table-card tbody tr').length, range: document.querySelector('.table-footer span')?.textContent || '',
    first: document.querySelector('.table-card tbody tr td:nth-child(3)')?.textContent })`);
  (tbl.rows >= 10 && /10[\s   .,]?000/.test(tbl.range) ? ok : fail).push(`table: ${tbl.rows} rows on page, "${tbl.range}"`);
  await navigate(`document.querySelectorAll('.table-card thead .sort-btn')[2].click()`);
  const desc = await ev(`() => ({ first: document.querySelector('.table-card tbody tr td:nth-child(3)')?.textContent, sort: document.querySelector('.table-card th[aria-sort=descending]') !== null })`);
  (tbl.first === 'Arendal' && desc.first === 'Ås' && desc.sort ? ok : fail).push(`Norwegian sort: city ↑ "${tbl.first}", ↓ "${desc.first}"`);
  await navigate(`(() => { const i = document.querySelector('.table-card input[name=q]'); i.value = 'Ørsta'; i.form.requestSubmit(); })()`);
  const found = await ev(`() => [...document.querySelectorAll('.table-card tbody tr')].every((tr) => tr.textContent.includes('Ørsta'))`);
  (found ? ok : fail).push('table search filters on the server');
  await page.goto(base + '/table?q=', 200);

  // language switch: cookie + reload, every text follows
  await page.goto(base + '/', 300);
  const before = await ev(`() => document.querySelector('.main-nav .nav-link').textContent`);
  await navigate(`(() => { const s = document.querySelector('.lang-switch select'); s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  const lang = await ev(`() => ({ after: document.querySelector('.main-nav .nav-link').textContent, lang: document.documentElement.lang })`);
  (lang.after !== before && lang.lang === 'en' ? ok : fail).push(`language switch: "${before}" → "${lang.after}" (lang=${lang.lang})`);
  await navigate(`(() => { const s = document.querySelector('.lang-switch select'); s.value = '${config.i18n.defaultLanguage}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);

  // forms: save disabled while invalid, live translated errors, draft kept on the server
  await page.goto(base + '/forms', 400);
  const form = await ev(`() => document.querySelector('main form [type=submit]:not([formaction])')?.disabled`);
  (form === true ? ok : fail).push('form save disabled while invalid');
  await ev(`async () => { const i = document.querySelector('main form [name=name]'); i.value = 'A'; i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }`);
  const live = await ev(`() => { const w = document.querySelector('[data-field=name]'); return { invalid: w.classList.contains('is-invalid'), text: w.querySelector('.field-error')?.textContent || '', alert: !!document.querySelector('[data-form-alert] .alert') }; }`);
  (live.invalid && live.text && !/form\./.test(live.text) && live.alert ? ok : fail).push(`live validation: "${live.text}"`);
  await page.goto(base + '/colors', 200);
  await page.goto(base + '/forms', 300);
  const kept = await ev(`() => document.querySelector('main form [name=name]').value`);
  (kept === 'A' ? ok : fail).push(`form draft kept after leaving the page ("${kept}")`);

  // dual list: styled by the design system's CSS, moves an item, posts it as a hidden input
  const dl = await ev(`async () => { const w = document.querySelector('main form .dual-list'); if (!w) return { found: false };
    const styled = getComputedStyle(w).display === 'grid' && getComputedStyle(w.querySelector('.dl-pane')).borderStyle !== 'none';
    w.querySelector('.dl-a [role=option]').click(); await new Promise(r => setTimeout(r, 100)); w.querySelector('[data-dl=add]').click(); await new Promise(r => setTimeout(r, 150));
    return { found: true, styled, moved: w.querySelectorAll('.dl-b [role=option]').length, hidden: w.querySelectorAll('input[type=hidden][name=members]').length }; }`);
  (dl.found && dl.styled && dl.moved === 1 && dl.hidden === 1 ? ok : fail).push(`dual list ${!dl.found ? 'missing' : !dl.styled ? 'unstyled (no .dual-list CSS from the design system?)' : dl.moved === 1 && dl.hidden === 1 ? 'moves items' : `did not move the item (${dl.moved}/${dl.hidden})`}`);

  // board: swimlanes styled by the design system's CSS, keyboard move (round-trips to the server: wait for the swap), lane collapse
  await page.goto(base + '/board', 400);
  const bd = await ev(`async () => { const w = document.querySelector('main .board'); if (!w) return { found: false };
    const k = (key) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    const until = async (f) => { for (let i = 0; i < 40 && !f(); i++) await new Promise(r => setTimeout(r, 100)); return f(); };
    const lanes = w.querySelectorAll('.board-lane').length, styled = getComputedStyle(w.querySelector('.board-row')).display === 'grid';
    const cols = w.querySelectorAll('.board-col-head').length, over = w.querySelector('.board-col-head.is-over-limit .board-count')?.textContent || '';
    const c = w.querySelector('.board-cell .board-card'), id = c.dataset.id, from = c.closest('ul').getAttribute('aria-label');
    const cell = () => w.querySelector('.board-card[data-id="' + id + '"]')?.closest('ul').getAttribute('aria-label');
    c.focus(); k(' '); k('ArrowRight'); k(' ');
    const moved = await until(() => cell() !== from && !w.querySelector('.is-grabbed')), focused = document.activeElement?.dataset?.id === id;
    const said = w.querySelector('[aria-live]').textContent;
    const b = w.querySelector('.board-lane-head button'); b.click(); const collapsed = b.getAttribute('aria-expanded') === 'false' && w.querySelector('#' + b.getAttribute('aria-controls')).hidden;
    w.querySelector('.board-lane-head button').click(); await new Promise(r => setTimeout(r, 300));
    return { found: true, lanes, styled, cols, over, moved, focused, said, collapsed, id, to: cell() }; }`);
  (bd.found && bd.styled && bd.lanes >= 3 && bd.moved && bd.focused && bd.collapsed ? ok : fail).push(bd.found ? `board: ${bd.lanes} swimlanes, ${bd.cols} columns ("${bd.over}")${bd.styled ? '' : ', UNSTYLED (no Board CSS from the design system?)'}${bd.moved ? `, keyboard move ("${bd.said}")` : ', keyboard move FAILED'}${bd.focused ? '' : ', focus LOST'}${bd.collapsed ? ', lane collapses' : ', collapse FAILED'}` : 'board missing');
  // the move is kept on the server (session): reload and check
  await page.goto(base + '/board', 300);
  const boardKept = bd.found && await ev(`() => document.querySelector('.board-card[data-id="${bd.id}"]')?.closest('ul').getAttribute('aria-label')`);
  (bd.moved && boardKept === bd.to ? ok : fail).push(`board move kept on the server after reload ("${boardKept}")`);

  // modal: opens, closes with a result, toasts it
  await page.goto(base + '/modals', 300);
  const modal = await ev(`async () => { document.querySelector('[data-modal-open=dlg-okcancel]').click(); await new Promise(r => setTimeout(r, 150));
    const d = document.getElementById('dlg-okcancel'), opened = d.open; d.querySelector('.modal-footer [data-modal-close=ok]').click(); await new Promise(r => setTimeout(r, 200));
    return { opened, closed: !d.open, toast: document.querySelector('.toast-stack .toast')?.textContent || '' }; }`);
  (modal.opened && modal.closed && modal.toast.includes('ok') ? ok : fail).push(`modal opens, closes and toasts ("${modal.toast.trim()}")`);

  // tabs: keyboard
  await page.goto(base + '/tabs', 200);
  const tabs = await ev(`() => { const t = document.querySelector('[role=tab][aria-selected=true]'); t.focus(); t.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const now = document.querySelector('[data-tabs] [role=tab][aria-selected=true]'); return { moved: now !== t, panel: !document.getElementById(now.getAttribute('aria-controls')).hidden }; }`);
  (tabs.moved && tabs.panel ? ok : fail).push('tabs: arrow keys switch tab and panel');

  await page.goto(base + '/', 500);
  await page.screenshot(path.join(app, '_check-home.png'), { x: 0, y: 0, width: 1440, height: 900 });
  await page.goto(base + '/panels', 500);
  await page.screenshot(path.join(app, '_check-panels.png'), { x: 0, y: 0, width: 1440, height: 900 });

  await page.viewport(390, 844, true);
  await page.goto(base + '/forms', 400);
  const mob = await ev(`async () => { document.querySelector('.nav-toggle').click(); await new Promise(r => setTimeout(r, 250)); return { open: document.querySelector('#main-nav').classList.contains('open') || document.querySelector('.nav-toggle').getAttribute('aria-expanded') === 'true', overflow: document.documentElement.scrollWidth > innerWidth }; }`);
  (mob.open ? ok : fail).push('mobile hamburger opens');
  (mob.overflow ? fail : ok).push('no horizontal scroll at 390px');
} catch (e) {
  fail.push(`browser check crashed: ${e.message}`);
} finally { await page.close(); stopServer(); }

const errs = [...new Set(errors)].filter((e) => !/favicon|net::ERR|Failed to load resource|fonts\.g|flower\.mp4/i.test(e));
if (errs.length) fail.push('console errors: ' + errs.slice(0, 5).join(' | '));
const serverErrors = serverLog.split('\n').filter((l) => /fail:|Unhandled|Exception/.test(l)).slice(0, 3);
if (serverErrors.length) fail.push('server errors: ' + serverErrors.join(' | '));
report();
console.log(`SCREENSHOTS ${path.join(app, '_check-home.png')} ${path.join(app, '_check-panels.png')}`);
process.exit(fail.length ? 1 : 0);
