#!/usr/bin/env node
// Usage: node verify.mjs <app-folder> [--skip-tests] [--skip-build]
// 1. elm make + vite build (type check), 2. elm-test, 3. i18n key parity, 4. serve dist and drive headless
// Chrome/Edge through every route: console errors, h1 present, theme colour applied, no raw i18n keys, language switch,
// table loaded and sorted, form validation, dual list, board (keyboard move, lane collapse), modal, tabs, mobile menu, overflow, screenshots.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execSync } from 'node:child_process';

// Node < 22 has no global WebSocket (used by lib/cdp.mjs): re-run with the flag that enables it.
if (typeof WebSocket === 'undefined' && !process.execArgv.includes('--experimental-websocket')) {
  const { spawnSync } = await import('node:child_process');
  process.exit(spawnSync(process.execPath, ['--experimental-websocket', ...process.argv.slice(1)], { stdio: 'inherit' }).status ?? 1);
}
const { launch, sleep } = await import('./lib/cdp.mjs');

const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const app = path.resolve(args.find((a) => !a.startsWith('--')) || '.');
const ok = [], fail = [];
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
const run = (cmd) => { try { return { ok: true, out: strip(execSync(cmd, { cwd: app, stdio: 'pipe', encoding: 'utf8', maxBuffer: 64 << 20 })) }; } catch (e) { return { ok: false, out: strip(`${e.stdout || ''}${e.stderr || ''}`) }; } };

if (!flags.has('--skip-build')) {
  const t0 = Date.now(), b = run('npm run build');
  if (b.ok) ok.push(`elm make + vite build (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  else fail.push('build failed:\n' + b.out.split('\n').filter((l) => /^-- |^\d+\||\^|error|Error/.test(l)).slice(0, 25).join('\n'));
}
if (!flags.has('--skip-tests')) {
  const t = run('npx elm-test --compiler ./node_modules/.bin/elm');
  const passed = (t.out.match(/Passed:\s+(\d+)/) || [])[1], failed = (t.out.match(/Failed:\s+(\d+)/) || [])[1];
  (t.ok ? ok : fail).push(`elm-test: ${passed ?? '?'} passed, ${failed ?? '?'} failed`);
  if (!t.ok) fail.push(t.out.split('\n').filter((l) => /^↓|^✗|Expect|^\s+(Err|Ok|Just|Nothing|"|\[)|^-- |^\d+\|/.test(l)).slice(0, 20).join('\n'));
}

// i18n: nb, nn and en have the same keys (shared texts and every page)
{
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
  const dirs = [path.join(app, 'src/i18n/locales'), ...fs.readdirSync(path.join(app, 'src/Pages'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(app, 'src/Pages', d.name))];
  const bad = [];
  for (const d of dirs) {
    const keys = Object.fromEntries(['nb', 'nn', 'en'].filter((l) => fs.existsSync(path.join(d, `${l}.json`))).map((l) => [l, new Set(flat(JSON.parse(fs.readFileSync(path.join(d, `${l}.json`), 'utf8'))))]));
    if (Object.keys(keys).length === 0) continue;
    if (Object.keys(keys).length !== 3) { bad.push(`${path.relative(app, d)}: missing ${['nb', 'nn', 'en'].filter((l) => !keys[l]).join(', ')}.json`); continue; }
    for (const l of ['nn', 'en']) {
      const miss = [...keys.nb].filter((k) => !keys[l].has(k)), extra = [...keys[l]].filter((k) => !keys.nb.has(k));
      if (miss.length || extra.length) bad.push(`${path.relative(app, d)}/${l}.json: ${miss.length ? 'missing ' + miss.slice(0, 4).join(', ') : ''}${extra.length ? ' extra ' + extra.slice(0, 4).join(', ') : ''}`);
    }
  }
  (bad.length ? fail : ok).push(bad.length ? 'i18n keys differ: ' + bad.join('; ') : 'i18n: nb, nn and en have the same keys');
}

const dist = path.join(app, 'dist');
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.log(`PASS: ${ok.join('; ')}\nFAIL:\n  ${fail.join('\n  ') || 'no dist/ to serve'}`); process.exit(1); }

// tiny static server with SPA fallback 
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let p = path.join(dist, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(dist) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(dist, 'index.html');
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const config = JSON.parse(fs.readFileSync(path.join(app, 'src/design.config.json'), 'utf8'));
const routes = ['/', '/colors', '/typography', '/grid', '/buttons', '/tabs', '/forms', '/table', '/board', '/modals', '/spinner', '/panels', '/media', '/dashboard', '/header-footer'];

const page = await launch({ width: 1440, height: 900 });
const errors = [];
page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description?.split('\n')[0] || e.exceptionDetails.text));
page.on('Runtime.consoleAPICalled', (e) => e.type === 'error' && errors.push(e.args.map((a) => a.value ?? a.description).join(' ')));
const wait = (ms) => `await new Promise(r => setTimeout(r, ${ms}))`;
try {
  const bad = [];
  for (const r of routes) {
    await page.goto(base + r, 500);
    const res = await page.evaluate(`(() => ({ h1: !!document.querySelector('main h1, main h2'), primary: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim().toUpperCase(), cur: !!document.querySelector('.main-nav [aria-current]') || location.pathname === '/',
      raw: [...document.querySelectorAll('body *:not(script):not(style):not(code)')].flatMap((el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()))
        .filter((x) => /^(\\w+:)?[a-z][a-zA-Z0-9]*(\\.[a-zA-Z0-9_]+)+$/.test(x) && !/\\.(com|no|svg|png|org)$/.test(x)) }))()`);
    if (!res.h1) bad.push(`${r}: no heading`);
    if (res.primary !== config.colors.primary.toUpperCase()) bad.push(`${r}: --primary ${res.primary} ≠ config ${config.colors.primary}`);
    if (!res.cur) bad.push(`${r}: no active menu item`);
    if (res.raw.length) bad.push(`${r}: untranslated keys ${res.raw.slice(0, 3).join(', ')}`);
  }
  (bad.length ? fail : ok).push(bad.length ? 'routes: ' + bad.join('; ') : `${routes.length} routes render with theme colour and active menu item`);

  // client-side navigation through the menu (no reload)
  await page.goto(base + '/', 500);
  const nav = await page.evaluate(`(async () => { window.__noReload = 1; document.querySelector('.main-nav .has-sub .nav-link').click(); ${wait(150)};
    document.querySelector('.main-nav .sub-menu a').click(); ${wait(300)}; return { path: location.pathname, same: window.__noReload === 1, h1: document.querySelector('main h1')?.textContent }; })()`);
  (nav.same && nav.path !== '/' && nav.h1 ? ok : fail).push(`menu navigates without reload to ${nav.path} ("${nav.h1}")`);

  // table: data loaded, sorted (nb: Æ Ø Å after Z), paginated
  await page.goto(base + '/table', 1800);
  const tbl = await page.evaluate(`(async () => { const rows = document.querySelectorAll('.table-card tbody tr').length; const range = document.querySelector('.table-footer span')?.textContent || '';
    const btn = [...document.querySelectorAll('.table-card th .sort-btn')][1]; btn.click(); ${wait(400)}; btn.click(); ${wait(400)};
    const first = document.querySelector('.table-card tbody tr td:nth-child(2)')?.textContent || ''; return { rows, range, first }; })()`);
  (tbl.rows >= 10 && /10[\s .,  ]?000/.test(tbl.range) ? ok : fail).push(`table: ${tbl.rows} rows on page, "${tbl.range}"`);
  (/^([ÅØÆ]|Aa)/.test(tbl.first) ? ok : fail).push(`table sorts Norwegian: descending by name starts with "${tbl.first}" (Æ Ø Å and Aa after Z)`);

  // language switch without reload
  const lang = await page.evaluate(`(async () => { const s = document.querySelector('.lang-switch select'); const before = document.querySelector('.main-nav .nav-link').textContent; s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); ${wait(400)}; return { before, after: document.querySelector('.main-nav .nav-link').textContent, lang: document.documentElement.lang }; })()`);
  (lang.after !== lang.before && lang.lang === 'en' ? ok : fail).push(`language switch: "${lang.before}" → "${lang.after}"`);

  // form: save disabled until valid; errors only after touching
  await page.goto(base + '/forms', 500);
  const form = await page.evaluate(`(async () => { const save = document.querySelector('main form [type=submit]'); const disabled = save?.disabled; const i = document.querySelector('main form input[type=email]');
    i.value = 'x'; i.dispatchEvent(new InputEvent('input', { bubbles: true })); ${wait(200)}; return { disabled, err: !!document.querySelector('main form .field.is-invalid .field-error') }; })()`);
  (form.disabled === true ? ok : fail).push('form save disabled while invalid');
  (form.err ? ok : fail).push('form shows a translated error after typing');

  // dual list: styled by the design system's CSS, and moves an item
  const dl = await page.evaluate(`(async () => { const w = document.querySelector('main .dual-list'); if (!w) return { found: false };
    const styled = getComputedStyle(w).display === 'grid' && getComputedStyle(w.querySelector('.dl-pane')).borderStyle !== 'none';
    w.querySelector('.dl-a [role=option]').click(); ${wait(150)}; w.querySelector('[data-dl=add]').click(); ${wait(200)};
    return { found: true, styled, moved: w.querySelectorAll('.dl-b [role=option]').length }; })()`);
  (dl.found && dl.styled && dl.moved === 1 ? ok : fail).push(`dual list ${!dl.found ? 'missing' : !dl.styled ? 'unstyled (no .dual-list CSS from the design system?)' : dl.moved === 1 ? 'moves items' : 'did not move the item'}`);

  // board: swimlanes styled by the design system's CSS, keyboard move, lane collapse
  await page.goto(base + '/board', 500);
  const bd = await page.evaluate(`(async () => { const w = document.querySelector('main .board'); if (!w) return { found: false }; const tick = () => new Promise(r => setTimeout(r, 120));
    const k = (key) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    const lanes = w.querySelectorAll('.board-lane').length, styled = getComputedStyle(w.querySelector('.board-row')).display === 'grid';
    const cols = [...w.querySelectorAll('.board-col-head')].length, c = w.querySelector('.board-cell .board-card'), id = c.dataset.id, from = c.closest('ul').getAttribute('aria-label');
    c.focus(); k(' '); await tick(); k('ArrowRight'); await tick(); k(' '); await tick();
    const to = w.querySelector('.board-card[data-id="' + id + '"]')?.closest('ul').getAttribute('aria-label');
    const b = w.querySelector('.board-lane-head button'); b.click(); await tick(); const collapsed = b.getAttribute('aria-expanded') === 'false'; b.click(); await tick();
    return { found: true, lanes, styled, moved: from !== to, collapsed, cols }; })()`);
  (bd.found && bd.styled && bd.lanes >= 3 && bd.moved && bd.collapsed ? ok : fail).push(bd.found ? `board: ${bd.lanes} swimlanes, ${bd.cols} columns${bd.styled ? '' : ', UNSTYLED (no Board CSS from the design system?)'}${bd.moved ? ', keyboard move' : ', keyboard move FAILED'}${bd.collapsed ? ', lane collapses' : ', collapse FAILED'}` : 'board missing');

  // modal: opens as a native dialog and closes with its close button; toast appears
  await page.goto(base + '/modals', 500);
  const modal = await page.evaluate(`(async () => { document.querySelector('main .demo button').click(); ${wait(250)}; const open = !!document.querySelector('dialog[open]');
    document.querySelector('dialog[open] .modal-header button').click(); ${wait(250)}; return { open, closed: !document.querySelector('dialog[open]'), toast: !!document.querySelector('.toast-stack .toast') }; })()`);
  (modal.open && modal.closed && modal.toast ? ok : fail).push(`modal opens/closes (open ${modal.open}, closed ${modal.closed}, toast ${modal.toast})`);

  // tabs: keyboard
  await page.goto(base + '/tabs', 400);
  const tabs = await page.evaluate(`(async () => { const l = document.querySelector('main .tab-list'); l.querySelector('[role=tab][aria-selected=true]').focus();
    l.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); ${wait(150)}; return [...l.querySelectorAll('[role=tab]')].findIndex(t => t.getAttribute('aria-selected') === 'true'); })()`);
  (tabs === 1 ? ok : fail).push(`tabs: ArrowRight selects tab ${tabs + 1}`);

  await page.goto(base + '/', 800);
  await page.screenshot(path.join(app, '_check-home.png'), { x: 0, y: 0, width: 1440, height: 900 });
  await page.goto(base + '/panels', 600);
  await page.screenshot(path.join(app, '_check-panels.png'), { x: 0, y: 0, width: 1440, height: 900 });

  await page.viewport(390, 844, true);
  await page.goto(base + '/forms', 500);
  const mob = await page.evaluate(`(async () => { document.querySelector('.nav-toggle').click(); ${wait(250)}; return { open: document.querySelector('#main-nav').classList.contains('open') || document.querySelector('.nav-toggle').getAttribute('aria-expanded') === 'true', overflow: document.documentElement.scrollWidth > innerWidth }; })()`);
  await sleep(200);
  (mob.open ? ok : fail).push('mobile hamburger opens');
  (mob.overflow ? fail : ok).push('no horizontal scroll at 390px');
} finally { await page.close(); server.close(); }

const errs = [...new Set(errors)].filter((e) => !/favicon|net::ERR|Failed to load resource|fonts\.g|flower\.mp4/i.test(e));
if (errs.length) fail.push('console errors: ' + errs.slice(0, 5).join(' | '));
console.log(`PASS (${ok.length}): ${ok.join('; ')}`);
console.log(fail.length ? `FAIL (${fail.length}):\n  ${fail.join('\n  ')}` : 'FAIL: none');
console.log(`SCREENSHOTS ${path.join(app, '_check-home.png')} ${path.join(app, '_check-panels.png')}`);
process.exit(fail.length ? 1 : 0);
