#!/usr/bin/env node
// Usage: node verify.mjs <app-folder> [--skip-tests] [--skip-build]
// 1. ng build (strict template type-check), 2. unit tests, 3. serve dist and drive headless Chrome/Edge through every route:
// console errors, h1 present, theme colour applied, language switch, table loaded, mobile overflow, screenshots.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { launch, sleep } from './lib/cdp.mjs';

const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const app = path.resolve(args.find((a) => !a.startsWith('--')) || '.');
const ok = [], fail = [];
const run = (cmd) => { try { return { ok: true, out: execSync(cmd, { cwd: app, stdio: 'pipe', encoding: 'utf8' }) }; } catch (e) { return { ok: false, out: `${e.stdout || ''}${e.stderr || ''}` }; } };

if (!flags.has('--skip-build')) {
  const t0 = Date.now(), b = run('npm run build');
  if (b.ok) ok.push(`ng build (type-check) (${((Date.now() - t0) / 1000).toFixed(1)} s)`); else { fail.push('build failed:\n' + b.out.split('\n').filter((l) => /error|Error/.test(l)).slice(0, 15).join('\n')); }
}
if (!flags.has('--skip-tests')) {
  const t = run('npx ng test --watch=false --no-progress');
  const sum = (t.out.match(/Tests\s+(.*)/) || [])[1]?.replace(/\x1b\[[0-9;]*m/g, '').trim();
  (t.ok ? ok : fail).push(`unit tests: ${sum || (t.ok ? 'passed' : 'failed')}`);
  if (!t.ok) fail.push(t.out.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter((l) => /FAIL|AssertionError|Expected|Received/.test(l)).slice(0, 12).join('\n'));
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
try {
  const bad = [];
  for (const r of routes) {
    await page.goto(base + r, 300);
    const res = await page.evaluate(`(() => ({ h1: !!document.querySelector('main h1, main h2'), primary: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim().toUpperCase(), cur: !!document.querySelector('.main-nav [aria-current]') || location.pathname === '/' }))()`);
    if (!res.h1) bad.push(`${r}: no heading`);
    if (res.primary !== config.colors.primary.toUpperCase()) bad.push(`${r}: --primary ${res.primary} ≠ config ${config.colors.primary}`);
    if (!res.cur) bad.push(`${r}: no active menu item`);
  }
  (bad.length ? fail : ok).push(bad.length ? 'routes: ' + bad.join('; ') : `${routes.length} routes render with theme colour and active menu item`);

  // table: data loaded, sorted, paginated
  await page.goto(base + '/table', 1600);
  const tbl = await page.evaluate(`(() => { const rows = document.querySelectorAll('.table-card tbody tr').length; const range = document.querySelector('.table-footer span')?.textContent || ''; return { rows, range }; })()`);
  (tbl.rows >= 10 && /10[\s .,]?000/.test(tbl.range) ? ok : fail).push(`table: ${tbl.rows} rows on page, "${tbl.range}"`);

  // language switch without reload
  const lang = await page.evaluate(`(async () => { const s = document.querySelector('.lang-switch select'); const before = document.querySelector('.main-nav .nav-link').textContent; s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 300)); return { before, after: document.querySelector('.main-nav .nav-link').textContent, lang: document.documentElement.lang }; })()`);
  (lang.after !== lang.before && lang.lang === 'en' ? ok : fail).push(`language switch: "${lang.before}" → "${lang.after}"`);

  // form: save disabled until valid
  await page.goto(base + '/forms', 400);
  const form = await page.evaluate(`(() => document.querySelector('main form [type=submit]')?.disabled)()`);
  (form === true ? ok : fail).push('form save disabled while invalid');

  // dual list: styled by the design system's CSS, and moves an item
  const dl = await page.evaluate(`(async () => { const w = document.querySelector('main .dual-list'); if (!w) return { found: false };
    const styled = getComputedStyle(w).display === 'grid' && getComputedStyle(w.querySelector('.dl-pane')).borderStyle !== 'none';
    w.querySelector('.dl-a [role=option]').click(); await new Promise(r => setTimeout(r, 100)); w.querySelector('[data-dl=add]').click(); await new Promise(r => setTimeout(r, 150));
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

  await page.goto(base + '/', 600);
  await page.screenshot(path.join(app, '_check-home.png'), { x: 0, y: 0, width: 1440, height: 900 });
  await page.goto(base + '/panels', 600);
  await page.screenshot(path.join(app, '_check-panels.png'), { x: 0, y: 0, width: 1440, height: 900 });

  await page.viewport(390, 844, true);
  await page.goto(base + '/forms', 400);
  const mob = await page.evaluate(`(async () => { document.querySelector('.nav-toggle').click(); await new Promise(r => setTimeout(r, 250)); return { open: document.querySelector('#main-nav').classList.contains('open') || document.querySelector('.nav-toggle').getAttribute('aria-expanded') === 'true', overflow: document.documentElement.scrollWidth > innerWidth }; })()`);
  await sleep(200);
  (mob.open ? ok : fail).push('mobile hamburger opens');
  (mob.overflow ? fail : ok).push('no horizontal scroll at 390px');
} finally { await page.close(); server.close(); }

const errs = [...new Set(errors)].filter((e) => !/favicon|net::ERR|Failed to load resource|fonts\.g/i.test(e));
if (errs.length) fail.push('console errors: ' + errs.slice(0, 5).join(' | '));
console.log(`PASS (${ok.length}): ${ok.join('; ')}`);
console.log(fail.length ? `FAIL (${fail.length}):\n  ${fail.join('\n  ')}` : 'FAIL: none');
console.log(`SCREENSHOTS ${path.join(app, '_check-home.png')} ${path.join(app, '_check-panels.png')}`);
process.exit(fail.length ? 1 : 0);
