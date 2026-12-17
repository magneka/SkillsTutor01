#!/usr/bin/env node
// Usage: node validate.mjs <outDir>
// Static checks + headless run: console errors, interaction smoke tests, mobile overflow, screenshots.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, sleep } from './lib/cdp.mjs';

const out = path.resolve(process.argv[2] || '.'), file = path.join(out, 'index.html');
const html = fs.readFileSync(file, 'utf8');
const fail = [], ok = [];
const need = ['colors', 'fonts', 'grid', 'panels', 'buttons', 'tabs', 'forms', 'tables', 'board', 'modals', 'spinner', 'media', 'dashboard'];
need.forEach(id => (html.includes(`id="${id}"`) ? null : fail.push(`missing section #${id}`)));
if (/{{\w+}}/.test(html)) fail.push('unfilled placeholder ' + html.match(/{{\w+}}/)[0]);
const ext = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]).filter(u => !/fonts\.(googleapis|gstatic)\.com/.test(u));
if (ext.length) fail.push('external resources: ' + ext.join(', '));
ok.push(`static: ${need.length} sections, ${(html.length / 1024).toFixed(0)} KB, self-contained`);

const page = await launch();
const errors = [];
page.on('Runtime.exceptionThrown', e => errors.push(e.exceptionDetails.exception?.description?.split('\n')[0] || e.exceptionDetails.text));
page.on('Runtime.consoleAPICalled', e => e.type === 'error' && errors.push(e.args.map(a => a.value ?? a.description).join(' ')));
try {
  await page.goto(pathToFileURL(file).href, 600);
  const r = await page.evaluate(`(async () => {
    const $ = s => document.querySelector(s), res = {};
    const t = document.querySelectorAll('#tabs [role=tab]')[1]; t.click(); res.tabs = !document.getElementById(t.getAttribute('aria-controls')).hidden;
    const dis = document.querySelector('#tabs [aria-disabled=true]'); dis.click(); res.disabledTab = dis.getAttribute('aria-selected') !== 'true';
    res.tableRows = document.querySelectorAll('#data-table tbody tr').length;
    document.querySelector('#data-table .sort-btn[data-k=name]').click(); res.sorted = document.querySelector('#data-table th[aria-sort=ascending]') !== null;
    const f = document.querySelector('#forms form'); res.submitDisabled = f.querySelector('[type=submit]').disabled;
    const n = f.querySelector('#f-name'); n.focus(); n.value='x'; n.dispatchEvent(new Event('input')); n.dispatchEvent(new Event('blur'));
    res.invalidShown = n.closest('.field').classList.contains('is-invalid') && f.querySelector('.form-alert').classList.contains('show');
    const dl = document.querySelector('#f-team'), dw = dl?.nextElementSibling; dw?.querySelector('.dl-a li[data-i]')?.click(); dw?.querySelector('[data-dl=add]')?.click(); res.dualList = !!dl && dl.selectedOptions.length === 1 && dw.querySelectorAll('.dl-b li[data-i]').length === 1;
    document.querySelector('[data-open-modal=modal-form]').click(); res.modal = $('#modal-form').open; $('#modal-form').close();
    const img = document.querySelector('.media-card img'); res.imagesGenerated = img.src.startsWith('data:image/svg');
    res.swatches = document.querySelectorAll('.swatch').length; res.fontCards = document.querySelectorAll('.font-card .weights div').length;
    res.charts = document.querySelectorAll('#chart-bar rect').length > 0;
    const bd = document.querySelector('#board-demo'); res.boardLanes = bd?.querySelectorAll('.board-lane').length || 0; res.boardCards = bd?.querySelectorAll('.board-card').length || 0;
    if (bd && res.boardCards) { const k = (el, key) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      const c = bd.querySelector('.board-cell[data-col=todo] .board-card'), id = c.dataset.id; c.focus(); k(c, ' '); k(document.activeElement, 'ArrowRight'); k(document.activeElement, ' ');
      res.boardMove = bd.querySelector('.board-card[data-id="' + id + '"]')?.closest('.board-cell')?.dataset.col === 'progress' && !bd.querySelector('.is-grabbed');
      bd.querySelector('.board-lane-head button').click(); res.boardCollapse = bd.querySelector('.board-lane .board-row').hidden; bd.querySelector('.board-lane-head button').click();
      const g = bd.querySelector('.board-toolbar select'); g.value = 'epic'; g.dispatchEvent(new Event('input', { bubbles: true })); res.boardGroup = [...bd.querySelectorAll('.board-lane-name')].some(e => e.textContent === 'Checkout');
      g.value = 'assignee'; g.dispatchEvent(new Event('input', { bubbles: true })); }
    res.fontsLoaded = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g,'')).filter((v,i,a)=>a.indexOf(v)===i);
    res.logo = !!document.querySelector('.site-header .brand svg, .site-header .brand img');
    res.sticky = getComputedStyle($('.site-header')).position === 'sticky';
    const nl = [...document.querySelectorAll('.main-nav a[href^="#"], .side-nav a, .toc a')].map(a => a.hash).filter(h => h && h !== '#top');
    res.navLinks = nl.length; res.navBroken = nl.filter(h => !document.querySelector(h)).length;
    return res; })()`);
  const checks = { tabs: r.tabs, 'disabled tab ignored': r.disabledTab, 'table rendered': r.tableRows >= 5, 'table sort': r.sorted, 'submit disabled while invalid': r.submitDisabled,
    'invalid field + form alert': r.invalidShown, 'dual list moves items': r.dualList, 'modal opens': r.modal, 'images generated': r.imagesGenerated, swatches: r.swatches >= 15, 'font specimens': r.fontCards > 0, charts: r.charts, 'board swimlanes rendered': r.boardLanes >= 3 && r.boardCards >= 5, 'board keyboard move': r.boardMove, 'board lane collapses': r.boardCollapse, 'board regroups by epic': r.boardGroup, 'logo in header': r.logo, 'sticky header': r.sticky, 'section navigation links resolve': r.navLinks > 0 && r.navBroken === 0 };
  for (const [k, pass] of Object.entries(checks)) (pass ? ok : fail).push(k);
  ok.push('fonts loaded: ' + (r.fontsLoaded.join(', ') || 'none (offline?)'));
  await page.evaluate('window.scrollTo(0,0)'); await sleep(200);
  await page.screenshot(path.join(out, '_check-desktop.png'), { x: 0, y: 0, width: 1440, height: 900 });
  // mobile
  await page.viewport(390, 844, true); await page.goto(pathToFileURL(file).href, 400);
  const m = await page.evaluate(`(() => { const t = document.querySelector('.nav-toggle'); t.click(); const open = document.querySelector('#main-nav').classList.contains('open');
    const wide = [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.table-wrap, .board-scroll, pre, .sub-menu, .toast-stack, dialog')).slice(0, 5).map(e => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''));
    return { open, overflow: document.documentElement.scrollWidth > innerWidth, wide }; })()`);
  (m.open ? ok : fail).push('mobile hamburger opens menu');
  (m.overflow ? fail : ok).push('no horizontal scroll at 390px' + (m.overflow ? ` (wide: ${m.wide.join(', ')})` : ''));
  await sleep(150);
  await page.screenshot(path.join(out, '_check-mobile.png'), { x: 0, y: 0, width: 390, height: 700 });
} finally { await page.close(); }
const errs = [...new Set(errors)].filter(e => !/favicon|net::ERR|Failed to load resource/i.test(e));
if (errs.length) fail.push('console errors: ' + errs.slice(0, 5).join(' | '));
console.log(`PASS (${ok.length}): ${ok.join('; ')}`);
console.log(fail.length ? `FAIL (${fail.length}):\n  ${fail.join('\n  ')}` : 'FAIL: none');
console.log(`SCREENSHOTS ${path.join(out, '_check-desktop.png')} ${path.join(out, '_check-mobile.png')}`);
process.exit(fail.length ? 1 : 0);
