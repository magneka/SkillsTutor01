/* ===== Design system behaviour. Vanilla JS, no dependencies. Public API on window.DS ===== */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const icon = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DS = window.DS = {};

  /* --- header: hamburger + dropdowns (hover on desktop via CSS, click/keyboard everywhere) --- */
  const toggle = $('.nav-toggle'), nav = $('#main-nav');
  toggle?.addEventListener('click', () => { const o = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', o); });
  const closeSubs = except => $$('.nav-link[aria-expanded=true]').forEach(b => b !== except && b.setAttribute('aria-expanded', 'false'));
  $$('.nav-item.has-sub>.nav-link').forEach(b => {
    b.addEventListener('click', e => { e.preventDefault(); const o = b.getAttribute('aria-expanded') !== 'true'; closeSubs(b); b.setAttribute('aria-expanded', o); });
    b.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); b.setAttribute('aria-expanded', 'true'); b.nextElementSibling.querySelector('a')?.focus(); } });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.nav-item')) closeSubs(); if (!e.target.closest('.ctx-menu')) ctx.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const open = $('.nav-link[aria-expanded=true]'); closeSubs(); open?.focus(); ctx.hidden = true; } });
  $$('.nav-search').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); DS.toast(`Search: “${esc(f.querySelector('input').value || '…')}”`); }));

  /* --- section navigation: scrollspy marks the current section in the header menu / sidebar --- */
  const ids = new Set($$('.ds-section').map(s => s.id));
  const spy = $$('.main-nav a[href^="#"], .side-nav a, .toc a').filter(a => ids.has(a.hash.slice(1)));
  const setActive = id => {
    spy.forEach(a => { const on = a.hash === '#' + id; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); });
    $$('.main-nav .nav-item.has-sub > .nav-link').forEach(b => { const sub = b.parentElement.querySelectorAll('.sub-menu a'); if (![...sub].some(a => spy.includes(a))) return; const on = !!b.parentElement.querySelector('.sub-menu a.active'); on ? b.setAttribute('aria-current', 'location') : b.removeAttribute('aria-current'); });
  };
  if ('IntersectionObserver' in window && spy.length) {
    const io = new IntersectionObserver(es => es.forEach(en => en.isIntersecting && setActive(en.target.id)), { rootMargin: '-30% 0px -65% 0px' });
    $$('.ds-section').forEach(s => io.observe(s));
  }
  // following a menu link closes the dropdown and the mobile menu
  spy.forEach(a => a.addEventListener('click', () => { closeSubs(); nav?.classList.remove('open'); toggle?.setAttribute('aria-expanded', 'false'); a.blur(); }));

  /* --- code snippets generated from each demo --- */
  $$('.demo[data-code]').forEach(d => {
    const lines = d.innerHTML.replace(/^\n+|\s+$/g, '').split('\n');
    const ind = Math.min(...lines.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length));
    const det = document.createElement('details'); det.className = 'code';
    det.innerHTML = `<summary>Show code</summary><pre><code>${esc(lines.map(l => l.slice(ind)).join('\n'))}</code></pre>`;
    d.after(det);
  });

  /* --- swatches + scales (read live token values) --- */
  $$('[data-swatches]').forEach(g => {
    g.innerHTML = g.dataset.swatches.split(/\s+/).map(t => {
      const [name, label] = t.split(':'), v = css('--' + name).toUpperCase(), fg = css('--' + name + '-fg') || 'inherit';
      return `<div class="swatch"><div class="swatch-chip" style="background:var(--${name});color:${fg}">Aa</div><div class="swatch-meta"><b>${(label || name).replace(/_/g, ' ')}</b><code>--${name}</code><br><code>${v}</code></div></div>`;
    }).join('');
  });
  $$('[data-scale]').forEach(el => {
    const n = el.dataset.scale, steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
    el.innerHTML = `<div class="scale-strip" role="img" aria-label="${n} scale 50 to 900">${steps.map(s => `<span style="background:var(--${n}-${s});color:${s < 500 ? 'var(--' + n + '-900)' : '#fff'}">${s}</span>`).join('')}</div>`;
  });

  /* --- font specimens --- */
  $$('.font-card[data-font]').forEach(c => {
    const f = c.dataset.font, ws = (c.dataset.weights || '400,700').split(',').map(Number), it = c.dataset.italic === '1';
    const names = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };
    const sample = c.dataset.sample || 'The quick brown fox jumps over the lazy dog';
    c.insertAdjacentHTML('beforeend', `<div class="specimen" style="font-family:${f}">Aa Gg 123</div><div class="weights">${ws.map(w =>
      `<div style="font-family:${f};font-weight:${w}"><small>${w} ${names[w] || ''}</small><span>${esc(sample)}</span></div>` + (it ? `<div style="font-family:${f};font-weight:${w};font-style:italic"><small>${w} Italic</small><span>${esc(sample)}</span></div>` : '')).join('')}</div>`);
  });

  /* --- tabs (WAI-ARIA tabs pattern, automatic activation, disabled tabs skipped) --- */
  $$('[role=tablist]').forEach(list => {
    const tabs = $$('[role=tab]', list);
    const select = t => { if (t.getAttribute('aria-disabled') === 'true') return; tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; }); t.focus(); };
    tabs.forEach(t => { t.tabIndex = t.getAttribute('aria-selected') === 'true' ? 0 : -1; t.addEventListener('click', () => select(t)); });
    list.addEventListener('keydown', e => {
      const en = tabs.filter(t => t.getAttribute('aria-disabled') !== 'true'), i = en.indexOf(document.activeElement);
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); select(en[(i + k + en.length) % en.length]); } else if (e.key === 'Home') select(en[0]); else if (e.key === 'End') select(en[en.length - 1]);
    });
  });

  /* --- alerts + toasts --- */
  document.addEventListener('click', e => { const b = e.target.closest('[data-dismiss]'); if (b) b.closest('.alert, .toast')?.remove(); });
  let stack;
  DS.toast = (msg, type = '', ms = 3500) => {
    stack ||= Object.assign(document.body.appendChild(document.createElement('div')), { className: 'toast-stack', role: 'status' });
    const t = document.createElement('div'); t.className = `toast ${type ? 'toast-' + type : ''}`;
    t.innerHTML = `${icon(type === 'danger' ? 'alert' : type === 'success' ? 'check' : 'bell')}<div style="flex:1">${msg}</div><button class="alert-close" data-dismiss aria-label="Close">${icon('x')}</button>`;
    stack.append(t); setTimeout(() => t.remove(), ms);
  };
  $$('[data-toast]').forEach(b => b.addEventListener('click', () => DS.toast(b.dataset.toast, b.dataset.type)));

  /* --- modals (native <dialog>) --- */
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open-modal]'); if (o) document.getElementById(o.dataset.openModal).showModal();
    const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close(c.dataset.close || '');
    if (e.target.tagName === 'DIALOG' && !e.target.dataset.static) e.target.close('backdrop');
  });
  DS.modal = ({ title, body, kind = 'primary', iconName = 'info', buttons = [['Cancel', 'cancel', 'btn-outline'], ['OK', 'ok', '']] }) => new Promise(res => {
    const d = document.createElement('dialog'); d.className = 'modal'; d.setAttribute('aria-labelledby', 'dm-t');
    d.innerHTML = `<div class="modal-header"><h2 id="dm-t">${title}</h2><button class="btn btn-ghost btn-icon btn-sm" data-close="cancel" aria-label="Close">${icon('x')}</button></div>
      <div class="modal-body"><div class="modal-icon ${kind}">${icon(iconName)}</div><p>${body}</p></div>
      <div class="modal-footer">${buttons.map(([l, v, c]) => `<button class="btn ${c}" data-close="${v}">${l}</button>`).join('')}</div>`;
    document.body.append(d); d.addEventListener('close', () => { res(d.returnValue); d.remove(); }); d.showModal();
  });
  $$('[data-dialog]').forEach(b => b.addEventListener('click', async () => {
    const k = b.dataset.dialog;
    const cfg = {
      okcancel: { title: 'Save changes?', body: 'Your changes will be saved to the draft.', iconName: 'info' },
      confirm: { title: 'Delete project?', body: 'This permanently deletes the project and all its files. This cannot be undone.', kind: 'danger', iconName: 'trash', buttons: [['Cancel', 'cancel', 'btn-outline'], ['Delete', 'delete', 'btn-danger']] },
      alert: { title: 'Session expiring', body: 'You will be signed out in 2 minutes due to inactivity.', kind: 'info', iconName: 'alert', buttons: [['OK', 'ok', '']] },
    }[k];
    const r = await DS.modal(cfg); DS.toast(`Dialog closed with: <b>${r || 'escape'}</b>`, r === 'delete' ? 'danger' : '');
  }));

  /* --- dual list selector (accumulator): enhances <select multiple data-dual-list>; the select stays the form value ---
     data-labels="Available|Selected", data-ordered adds up/down buttons, <option data-locked> can't be moved (disabled options aren't submitted). Click toggles, double-click or Enter moves,
     Space toggles, Shift+arrows extend, Ctrl+A selects all, Delete removes, drag and drop between lists. */
  DS.dualList = sel => {
    if (sel.dataset.dlReady) return; sel.dataset.dlReady = 1;
    const [la, lb] = (sel.dataset.labels || 'Available|Selected').split('|'), ordered = 'ordered' in sel.dataset;
    const uid = sel.id || 'dl' + Math.random().toString(36).slice(2, 7), label = sel.id && $(`label[for="${sel.id}"]`);
    if (label) { label.id ||= uid + '-l'; label.htmlFor = uid + '-a'; }
    const fixed = o => o.disabled || 'locked' in o.dataset, opts = [...sel.options], other = k => (k === 'a' ? 'b' : 'a'), name = { a: la, b: lb };
    let chosen = opts.filter(o => o.selected);
    const hl = { a: new Set(), b: new Set() }, active = { a: null, b: null };
    const pane = k => `<div class="dl-pane dl-${k}"><div class="dl-head"><span id="${uid}-${k}h">${esc(name[k])}</span><span class="badge badge-neutral dl-count"></span></div>
      <input type="search" class="dl-filter" placeholder="Filter…" aria-label="Filter ${esc(name[k])}" aria-controls="${uid}-${k}">
      <ul class="dl-list" id="${uid}-${k}" role="listbox" aria-multiselectable="true" aria-labelledby="${label ? label.id + ' ' : ''}${uid}-${k}h" tabindex="0"></ul></div>`;
    const btn = (act, ic, txt) => `<button type="button" class="btn btn-outline btn-sm btn-icon" data-dl="${act}" aria-label="${txt}" data-tip="${txt}">${icon(ic)}</button>`;
    const w = document.createElement('div'); w.className = 'dual-list'; w.setAttribute('role', 'group');
    label && w.setAttribute('aria-labelledby', label.id); sel.getAttribute('aria-describedby') && w.setAttribute('aria-describedby', sel.getAttribute('aria-describedby'));
    w.innerHTML = pane('a') + `<div class="dl-actions">${btn('add', 'chevron', 'Add selected')}${btn('addAll', 'chevrons', 'Add all')}${btn('remove', 'chevron', 'Remove selected')}${btn('removeAll', 'chevrons', 'Remove all')}${ordered ? '<hr>' + btn('up', 'chevron', 'Move up') + btn('down', 'chevron', 'Move down') : ''}</div>` + pane('b') + '<span class="sr-only" aria-live="polite"></span>';
    sel.hidden = true; sel.after(w);
    const list = k => $(`#${uid}-${k}`, w), filter = k => $(`.dl-${k} .dl-filter`, w), live = $('[aria-live]', w), dis = () => sel.disabled;
    const items = k => (k === 'a' ? opts.filter(o => !chosen.includes(o)) : chosen);
    const visible = k => { const f = filter(k).value.trim().toLowerCase(); return items(k).filter(o => o.text.toLowerCase().includes(f)); };
    const oid = o => `${uid}-o${opts.indexOf(o)}`;
    const render = () => {
      ['a', 'b'].forEach(k => {
        const all = items(k), vis = visible(k), ul = list(k);
        [...hl[k]].forEach(o => !vis.includes(o) && hl[k].delete(o)); if (!vis.includes(active[k])) active[k] = null;
        ul.innerHTML = vis.map(o => `<li role="option" id="${oid(o)}" data-i="${opts.indexOf(o)}" aria-selected="${hl[k].has(o)}"${fixed(o) ? ' aria-disabled="true"' : dis() ? '' : ' draggable="true"'}${o === active[k] ? ' class="active"' : ''}>${esc(o.text)}</li>`).join('')
          || `<li class="dl-empty" role="presentation">${filter(k).value ? 'No matches' : 'No items'}</li>`;
        active[k] ? ul.setAttribute('aria-activedescendant', oid(active[k])) : ul.removeAttribute('aria-activedescendant');
        $(`.dl-${k} .dl-count`, w).textContent = vis.length === all.length ? all.length : `${vis.length} / ${all.length}`;
        ul.tabIndex = dis() ? -1 : 0; filter(k).disabled = dis();
      });
      const movable = k => visible(k).some(o => !fixed(o));
      const state = { add: !hl.a.size, addAll: !movable('a'), remove: ![...hl.b].some(o => !fixed(o)), removeAll: !movable('b'), up: !hl.b.size, down: !hl.b.size };
      $$('[data-dl]', w).forEach(b => (b.disabled = dis() || state[b.dataset.dl]));
      w.classList.toggle('is-disabled', dis());
    };
    const sync = () => { opts.forEach(o => (o.selected = chosen.includes(o))); if (ordered) chosen.forEach(o => sel.append(o)); sel.dispatchEvent(new Event('change', { bubbles: true })); };
    const move = (k, all) => {
      const pick = visible(k).filter(o => !fixed(o) && (all || hl[k].has(o))); if (!pick.length) return;
      chosen = k === 'a' ? [...chosen, ...pick] : chosen.filter(o => !pick.includes(o));
      const t = other(k); hl[k].clear(); active[k] = null; filter(t).value = ''; hl[t] = new Set(pick); active[t] = pick[0];
      sync(); render(); live.textContent = `${pick.length} ${pick.length > 1 ? 'items' : 'item'} moved to ${name[t]}`;
    };
    const reorder = d => {
      const arr = [...chosen], idx = arr.map((o, i) => (hl.b.has(o) ? i : -1)).filter(i => i >= 0); if (!idx.length) return;
      (d < 0 ? idx : idx.reverse()).forEach(i => { const j = i + d; if (j >= 0 && j < arr.length && !hl.b.has(arr[j])) [arr[i], arr[j]] = [arr[j], arr[i]]; });
      chosen = arr; sync(); render(); live.textContent = `Moved ${d < 0 ? 'up' : 'down'}`;
    };
    const acts = { add: () => move('a'), addAll: () => move('a', 1), remove: () => move('b'), removeAll: () => move('b', 1), up: () => reorder(-1), down: () => reorder(1) };
    w.addEventListener('click', e => { const b = e.target.closest('[data-dl]'); if (b && !b.disabled) acts[b.dataset.dl](); });
    ['a', 'b'].forEach(k => {
      const ul = list(k);
      filter(k).addEventListener('input', render);
      ul.addEventListener('click', e => {
        const li = e.target.closest('li[data-i]'); if (!li || dis()) return; const o = opts[li.dataset.i];
        if (e.shiftKey && active[k]) { const v = visible(k), [x, y] = [v.indexOf(active[k]), v.indexOf(o)].sort((p, q) => p - q); v.slice(x, y + 1).forEach(i => hl[k].add(i)); }
        else hl[k].has(o) ? hl[k].delete(o) : hl[k].add(o);
        active[k] = o; render(); ul.focus();
      });
      ul.addEventListener('dblclick', e => { const li = e.target.closest('li[data-i]'); if (!li || dis()) return; hl[k] = new Set([opts[li.dataset.i]]); move(k); });
      ul.addEventListener('focus', () => { if (!active[k] && visible(k).length) { active[k] = visible(k)[0]; render(); } });
      ul.addEventListener('keydown', e => {
        const v = visible(k); if (!v.length) return; let i = v.indexOf(active[k]);
        const go = n => { i = Math.max(0, Math.min(v.length - 1, n)); active[k] = v[i]; if (e.shiftKey) hl[k].add(v[i]); render(); $(`#${oid(v[i])}`, w)?.scrollIntoView({ block: 'nearest' }); };
        if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') go(i - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(v.length - 1);
        else if (e.key === ' ' && active[k]) { hl[k].has(active[k]) ? hl[k].delete(active[k]) : hl[k].add(active[k]); render(); }
        else if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey)) { v.forEach(o => hl[k].add(o)); render(); }
        else if (e.key === 'Enter' || (k === 'b' && (e.key === 'Delete' || e.key === 'Backspace'))) { if (!hl[k].size && active[k]) hl[k].add(active[k]); move(k); }
        else return;
        e.preventDefault();
      });
      ul.addEventListener('dragstart', e => { const li = e.target.closest('li[data-i]'); if (!li) return; const o = opts[li.dataset.i]; if (!hl[k].has(o)) hl[k] = new Set([o]); e.dataTransfer.setData('text/plain', uid + k); e.dataTransfer.effectAllowed = 'move'; });
      ul.addEventListener('dragover', e => { if (dis()) return; e.preventDefault(); ul.classList.add('dl-over'); });
      ul.addEventListener('dragleave', () => ul.classList.remove('dl-over'));
      ul.addEventListener('drop', e => { e.preventDefault(); ul.classList.remove('dl-over'); if (e.dataTransfer.getData('text/plain') === uid + other(k)) move(other(k)); });
    });
    sel.form?.addEventListener('reset', () => setTimeout(() => { chosen = opts.filter(o => o.selected); hl.a.clear(); hl.b.clear(); render(); }));
    render();
    return { refresh: () => { chosen = opts.filter(o => o.selected); render(); }, el: w };
  };
  $$('select[data-dual-list]').forEach(DS.dualList);

  /* --- form validation: label error state, form alert, submit disabled while invalid --- */
  DS.validate = form => {
    const fields = $$('input,select,textarea', form).filter(i => i.name && !i.disabled);
    const alert = $('.form-alert', form), submit = $('[type=submit]', form);
    const check = (i, show) => {
      const f = i.closest('.field'); if (!f) return;
      const group = i.type === 'checkbox' && i.dataset.group ? $$(`[data-group="${i.dataset.group}"]`, form) : null;
      const bad = group ? !group.some(x => x.checked) : !i.checkValidity() || (i.minLength > 0 && i.value.length > 0 && i.value.length < i.minLength);
      if (show) { f.classList.toggle('is-invalid', bad); i.setAttribute('aria-invalid', bad); }
      return !bad;
    };
    const refresh = () => {
      const touched = fields.filter(i => i.dataset.touched);
      const badTouched = touched.filter(i => !check(i, true)).length;
      const allOk = fields.every(i => check(i, false));
      submit && (submit.disabled = !allOk);
      alert?.classList.toggle('show', badTouched > 0);
      if (alert) $('.form-alert-count', alert).textContent = badTouched;
    };
    fields.forEach(i => { ['input', 'change', 'blur'].forEach(ev => i.addEventListener(ev, () => { if (ev !== 'input' || i.dataset.touched) i.dataset.touched = 1; refresh(); })); });
    form.addEventListener('submit', e => { e.preventDefault(); fields.forEach(i => i.dataset.touched = 1); refresh(); if (fields.every(i => check(i, false))) { DS.loading(900, 'Submitting…').then(() => { DS.toast('Form submitted', 'success'); form.closest('dialog')?.close('submitted'); }); } });
    form.addEventListener('reset', () => setTimeout(() => { fields.forEach(i => { delete i.dataset.touched; i.closest('.field')?.classList.remove('is-invalid'); }); refresh(); }));
    refresh();
  };
  $$('form[data-validate]').forEach(DS.validate);
  $$('[data-demo-invalid]').forEach(f => { f.classList.add('is-invalid'); });

  /* --- spinner overlay: blocks the whole page (inert + aria-busy) --- */
  DS.loading = (ms = 2000, text = 'Loading…') => new Promise(res => {
    const o = $('#overlay'), page = $('#page'); $('.overlay-text', o).textContent = text;
    o.classList.add('show'); page.inert = true; page.setAttribute('aria-busy', 'true');
    setTimeout(() => { o.classList.remove('show'); page.inert = false; page.removeAttribute('aria-busy'); res(); }, ms);
  });
  $$('[data-loading]').forEach(b => b.addEventListener('click', () => DS.loading(+b.dataset.loading || 2000)));
  $$('[data-btn-loading]').forEach(b => b.addEventListener('click', () => { b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true'); setTimeout(() => { b.classList.remove('is-loading'); b.removeAttribute('aria-busy'); }, 1800); }));

  /* --- data table: filter per column, global search, sort, pagination, stacked on mobile --- */
  DS.dataTable = (root, cols, rows) => {
    let sortKey = null, dir = 1, page = 1, size = 5; const filters = {};
    root.innerHTML = `<div class="table-toolbar"><input type="search" placeholder="Search all columns…" aria-label="Search table"><span class="badge badge-neutral" aria-live="polite"></span></div>
      <div class="table-wrap"><table class="table table-hover table-stack"><thead><tr>${cols.map(c => `<th scope="col" aria-sort="none"><button class="sort-btn" data-k="${c.key}">${c.label}${icon('sort')}</button></th>`).join('')}</tr>
      <tr class="filter-row">${cols.map(c => `<th>${c.options ? `<select data-f="${c.key}" aria-label="Filter ${c.label}"><option value="">All</option>${c.options.map(o => `<option>${o}</option>`).join('')}</select>` : `<input data-f="${c.key}" placeholder="Filter" aria-label="Filter ${c.label}">`}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
      <div class="table-footer"><label>Rows <select aria-label="Rows per page">${[5, 10, 25].map(n => `<option>${n}</option>`).join('')}</select></label><span class="range"></span><ul class="pagination" aria-label="Pagination"></ul></div>`;
    const tb = $('tbody', root), q = $('.table-toolbar input', root);
    const render = () => {
      const term = q.value.toLowerCase();
      let r = rows.filter(x => (!term || cols.some(c => String(x[c.key]).toLowerCase().includes(term))) && Object.entries(filters).every(([k, v]) => !v || (cols.find(c => c.key === k).options ? x[k] === v : String(x[k]).toLowerCase().includes(v.toLowerCase()))));
      if (sortKey) r = [...r].sort((a, b) => (a[sortKey] > b[sortKey] ? 1 : a[sortKey] < b[sortKey] ? -1 : 0) * dir);
      const pages = Math.max(1, Math.ceil(r.length / size)); page = Math.min(page, pages);
      const slice = r.slice((page - 1) * size, page * size);
      tb.innerHTML = slice.map(x => `<tr>${cols.map(c => `<td data-label="${c.label}">${c.render ? c.render(x[c.key]) : esc(x[c.key])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="text-center text-muted">No matching rows</td></tr>`;
      $('.range', root).textContent = r.length ? `${(page - 1) * size + 1}–${(page - 1) * size + slice.length} of ${r.length}` : '0 results';
      $('.badge', root).textContent = `${r.length} rows`;
      const btn = (l, p, dis, cur, al) => `<li><button data-p="${p}" ${dis ? 'disabled' : ''} ${cur ? 'aria-current="page"' : ''} aria-label="${al || 'Page ' + l}">${l}</button></li>`;
      $('.pagination', root).innerHTML = btn('‹', page - 1, page === 1, 0, 'Previous page') + Array.from({ length: pages }, (_, i) => btn(i + 1, i + 1, 0, i + 1 === page)).join('') + btn('›', page + 1, page === pages, 0, 'Next page');
    };
    root.addEventListener('click', e => {
      const s = e.target.closest('.sort-btn'); const p = e.target.closest('[data-p]');
      if (s) { const k = s.dataset.k; dir = sortKey === k ? -dir : 1; sortKey = k; $$('th[aria-sort]', root).forEach(th => th.setAttribute('aria-sort', th.contains(s) ? (dir > 0 ? 'ascending' : 'descending') : 'none')); render(); }
      if (p && !p.disabled) { page = +p.dataset.p; render(); }
    });
    root.addEventListener('input', e => { if (e.target.dataset.f !== undefined) filters[e.target.dataset.f] = e.target.value; if (e.target.closest('.table-footer')) size = +e.target.value; page = 1; render(); });
    render();
  };
  const people = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Linus Torvalds', 'Margaret Hamilton', 'Ken Thompson', 'Barbara Liskov', 'Dennis Ritchie', 'Radia Perlman', 'Tim Berners-Lee', 'Frances Allen', 'Donald Knuth', 'Katherine Johnson', 'Guido van Rossum', 'Hedy Lamarr', 'Bjarne Stroustrup', 'Anita Borg', 'John McCarthy', 'Shafi Goldwasser', 'Edsger Dijkstra', 'Sophie Wilson', 'Niklaus Wirth'];
  const roles = ['Developer', 'Designer', 'Architect', 'Manager', 'Analyst'], statuses = ['Active', 'Pending', 'Away', 'Inactive'];
  const rows = people.map((n, i) => ({ id: 1001 + i, name: n, role: roles[(i * 3) % 5], status: statuses[(i * 7) % 4], projects: (i * 13) % 17 + 1, joined: `20${String(14 + (i % 11)).padStart(2, '0')}-${String((i % 12) + 1).padStart(2, '0')}-${String((i * 5) % 27 + 1).padStart(2, '0')}` }));
  const statusBadge = s => `<span class="badge badge-${{ Active: 'success', Pending: 'warning', Away: 'info', Inactive: 'neutral' }[s]}">${s}</span>`;
  const dt = $('#data-table');
  dt && DS.dataTable(dt, [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'role', label: 'Role', options: roles }, { key: 'status', label: 'Status', options: statuses, render: statusBadge }, { key: 'projects', label: 'Projects' }, { key: 'joined', label: 'Joined' }], rows);
  $$('[data-table-demo]').forEach(w => {
    w.innerHTML = `<table class="table ${w.dataset.tableDemo}"><caption class="sr-only">${w.dataset.tableDemo || 'default'} table</caption><thead><tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Projects</th></tr></thead><tbody>${rows.slice(0, 4).map(r => `<tr><td>${r.name}</td><td>${r.role}</td><td>${statusBadge(r.status)}</td><td>${r.projects}</td></tr>`).join('')}</tbody></table>`;
  });
  const mini = $('#dash-table');
  mini && (mini.innerHTML = rows.slice(0, 5).map(r => `<tr><td>${r.name}</td><td>${r.role}</td><td>${statusBadge(r.status)}</td></tr>`).join(''));

  /* --- board with swimlanes: status columns (WIP limits), lanes grouped by a card field, drag and drop, keyboard moves, details dialog ---
     DS.board(el, { columns: [{ key, label, limit }], cards: [{ id, title, status, type: story|bug|task, priority: highest|high|medium|low, assignee, epic, points, labels }], groupBy: 'assignee'|'epic'|'priority'|'' })
     Keyboard on a card: arrows move focus; Space picks it up, then arrows move it (left/right = column, up/down = order, then lane), Space drops, Esc cancels; Enter opens it. */
  DS.board = (root, { columns, cards, groupBy = 'assignee' }) => {
    cards = cards.map(c => ({ ...c }));
    const PRI = ['highest', 'high', 'medium', 'low'], uid = 'bd' + Math.random().toString(36).slice(2, 7);
    const TYPE = { story: ['Story', 'bookmark'], bug: ['Bug', 'bug'], task: ['Task', 'check'] }, typ = c => TYPE[c.type] || TYPE.task;
    const PICON = { highest: 'chevrons', high: 'chevron', medium: 'equal', low: 'chevron' };
    const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
    const tone = s => ['primary', 'accent', 'extra1', 'extra2', 'secondary'][[...String(s)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 5];
    const avatar = n => n ? `<span class="avatar" style="--av:var(--${tone(n)});--avf:var(--${tone(n)}-fg)" title="${esc(n)}"><span aria-hidden="true">${esc(n.split(' ').map(w => w[0]).slice(0, 2).join(''))}</span><span class="sr-only">Assignee: ${esc(n)}</span></span>`
      : `<span class="avatar avatar-empty" title="Unassigned">${icon('user')}<span class="sr-only">Unassigned</span></span>`;
    const prio = p => p ? `<span class="priority priority-${p}" title="${cap(p)} priority">${icon(PICON[p] || 'equal')}<span class="sr-only">${cap(p)} priority</span></span>` : '';
    const laneOf = c => (groupBy && c[groupBy]) || '';
    const laneLabel = v => !groupBy ? 'All issues' : v ? (groupBy === 'priority' ? cap(v) : v) : { assignee: 'Unassigned', epic: 'No epic', priority: 'No priority' }[groupBy];
    const laneLead = v => groupBy === 'assignee' ? avatar(v) : groupBy === 'priority' ? prio(v) : v ? `<span class="epic-dot" style="--e:var(--${tone(v)})"></span>` : '';
    const collapsed = new Set(); let term = '', grabbed = null, snapshot = null, drag = null;
    root.classList.add('board');
    root.innerHTML = `<div class="board-toolbar"><input type="search" placeholder="Filter cards…" aria-label="Filter cards">
      <label>Group by <select aria-label="Group swimlanes by">${[['assignee', 'Assignee'], ['epic', 'Epic'], ['priority', 'Priority'], ['', 'None']].map(([k, l]) => `<option value="${k}"${k === groupBy ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <button type="button" class="btn btn-ghost btn-sm" data-b="collapse"></button><span class="badge badge-neutral"></span></div>
      <div class="board-scroll"><div class="board-inner" style="--cols:${columns.length}"></div></div>
      <p class="sr-only" id="${uid}-help">Press Space to pick up the card, arrow keys to move it, Space to drop it, Escape to cancel. Enter opens it.</p><div class="sr-only" aria-live="assertive"></div>`;
    const inner = $('.board-inner', root), say = t => { $('[aria-live]', root).textContent = t; };
    const match = c => !term || [c.id, c.title, c.epic, c.assignee, ...(c.labels || [])].some(v => String(v || '').toLowerCase().includes(term));
    const lanes = () => {
      const vals = [...new Set(cards.map(laneOf))];
      return groupBy === 'priority' ? vals.sort((a, b) => (PRI.indexOf(a) + 1 || 9) - (PRI.indexOf(b) + 1 || 9)) : vals.sort((a, b) => !a - !b || a.localeCompare(b, document.documentElement.lang || undefined));
    };
    const card = (c, done) => `<li class="board-card${done ? ' is-done' : ''}${c.id === grabbed ? ' is-grabbed' : ''}" data-id="${esc(c.id)}" tabindex="0" draggable="true" aria-describedby="${uid}-help">
      <p class="board-card-title">${esc(c.title)}</p>${c.epic || c.labels?.length ? `<div class="board-card-tags">${c.epic ? `<span class="epic-tag" style="--e:var(--${tone(c.epic)})"><span class="sr-only">Epic: </span>${esc(c.epic)}</span>` : ''}${(c.labels || []).map(l => `<span class="badge badge-neutral">${esc(l)}</span>`).join('')}</div>` : ''}
      <div class="board-card-meta"><span class="issue-type type-${c.type in TYPE ? c.type : 'task'}" title="${typ(c)[0]}">${icon(typ(c)[1])}<span class="sr-only">${typ(c)[0]}</span></span><span class="board-key">${esc(c.id)}</span><span class="board-spacer"></span>${c.points != null ? `<span class="board-points" title="Story points"><span class="sr-only">Story points: </span>${esc(c.points)}</span>` : ''}${prio(c.priority)}${avatar(c.assignee)}</div></li>`;
    const render = () => {
      const counts = columns.map(col => cards.filter(c => c.status === col.key).length), shown = cards.filter(match);
      const head = `<div class="board-row board-head">${columns.map((col, i) => { const over = col.limit && counts[i] > col.limit;
        return `<div class="board-col-head${over ? ' is-over-limit' : ''}"><span>${esc(col.label)}</span><span class="board-count">${counts[i]}${col.limit ? `<small> / max ${col.limit}</small>` : ''}${over ? '<span class="sr-only">, over the limit</span>' : ''}</span></div>`; }).join('')}</div>`;
      inner.innerHTML = head + lanes().map((v, li) => {
        const vis = shown.filter(c => laneOf(c) === v), open = !collapsed.has(v), id = `${uid}-l${li}`, n = `${vis.length} issue${vis.length === 1 ? '' : 's'}`;
        if (term && !vis.length) return '';
        return `<section class="board-lane" data-lane="${esc(v)}" aria-label="${esc(laneLabel(v))}">${groupBy ? `<h3 class="board-lane-head"><button type="button" aria-expanded="${open}" aria-controls="${id}">${icon('chevron')}${laneLead(v)}<span class="board-lane-name">${esc(laneLabel(v))}</span><span class="board-lane-count">${n}</span></button></h3>` : ''}
          <div class="board-row" id="${id}"${open ? '' : ' hidden'}>${columns.map((col, ci) => `<ul class="board-cell" data-col="${esc(col.key)}" aria-label="${esc(laneLabel(v))}, ${esc(col.label)}">${vis.filter(c => c.status === col.key).map(c => card(c, ci === columns.length - 1)).join('')}</ul>`).join('')}</div></section>`;
      }).join('') + (shown.length ? '' : '<p class="board-empty text-muted">No cards match the filter.</p>');
      $('.badge', root).textContent = `${shown.length} issue${shown.length === 1 ? '' : 's'}`;
      const all = groupBy && lanes().every(v => collapsed.has(v));
      Object.assign($('[data-b=collapse]', root), { textContent: all ? 'Expand all' : 'Collapse all', disabled: !groupBy });
    };
    const byId = id => cards.find(c => c.id === id), el = id => $(`.board-card[data-id="${CSS.escape(id)}"]`, inner);
    const visibleLanes = () => $$('.board-lane', inner).filter(l => !$('.board-row', l).hidden);
    const cellIds = cell => $$('.board-card', cell).map(e => e.dataset.id);
    const where = c => { const e = el(c.id), cell = e.closest('.board-cell'), ids = cellIds(cell); return `${columns.find(col => col.key === c.status).label}${groupBy ? ', ' + laneLabel(laneOf(c)) : ''}, position ${ids.indexOf(c.id) + 1} of ${ids.length}`; };
    // move card c to a column + lane, before card beforeId (or last in that cell)
    const move = (c, status, lane, beforeId) => {
      cards.splice(cards.indexOf(c), 1); c.status = status;
      if (groupBy && laneOf(c) !== lane) c[groupBy] = lane || undefined;
      const i = beforeId ? cards.findIndex(x => x.id === beforeId) : -1; i < 0 ? cards.push(c) : cards.splice(i, 0, c);
      render(); el(c.id)?.focus();
    };
    const target = (cell, idx) => ({ status: cell.dataset.col, lane: cell.closest('.board-lane').dataset.lane, before: cellIds(cell).filter(x => x !== grabbed)[idx] });
    const details = async c => {
      const col = columns.find(x => x.key === c.status);
      const r = await DS.modal({ title: `${esc(c.id)}: ${esc(c.title)}`, iconName: typ(c)[1], body: `<b>${typ(c)[0]}</b> in <b>${esc(col.label)}</b><br>Assignee: ${esc(c.assignee || 'Unassigned')}<br>Epic: ${esc(c.epic || 'None')}<br>Priority: ${cap(c.priority) || 'None'}<br>Story points: ${c.points ?? '–'}<br><br>Move to:`,
        buttons: [...columns.filter(x => x !== col).map(x => [esc(x.label), 'col:' + x.key, 'btn-outline btn-sm']), ['Close', 'cancel', 'btn-sm']] });
      if (r?.startsWith('col:')) { move(c, r.slice(4), laneOf(c)); DS.toast(`${esc(c.id)} moved to <b>${esc(columns.find(x => x.key === c.status).label)}</b>`, 'success'); } else el(c.id)?.focus();
    };
    root.addEventListener('input', e => {
      if (e.target.type === 'search') { term = e.target.value.trim().toLowerCase(); render(); }
      if (e.target.tagName === 'SELECT') { groupBy = e.target.value; collapsed.clear(); render(); }
    });
    root.addEventListener('click', e => {
      const lb = e.target.closest('.board-lane-head button'), cb = e.target.closest('[data-b=collapse]'), ce = e.target.closest('.board-card');
      if (lb) { const o = lb.getAttribute('aria-expanded') !== 'true', v = lb.closest('.board-lane').dataset.lane; o ? collapsed.delete(v) : collapsed.add(v); render(); $(`.board-lane[data-lane="${CSS.escape(v)}"] .board-lane-head button`, inner).focus(); }
      if (cb) { const ls = lanes(), all = ls.every(v => collapsed.has(v)); ls.forEach(v => all ? collapsed.delete(v) : collapsed.add(v)); render(); }
      if (ce && !grabbed) details(byId(ce.dataset.id));
    });
    root.addEventListener('keydown', e => {
      const ce = e.target.closest?.('.board-card'); if (!ce) return;
      const c = byId(ce.dataset.id), cell = ce.closest('.board-cell'), lane = ce.closest('.board-lane'), ci = columns.findIndex(x => x.key === cell.dataset.col);
      const cellAt = (ln, i) => ln && $(`.board-cell[data-col="${CSS.escape(columns[i].key)}"]`, ln);
      const k = e.key, ls = visibleLanes(), lnI = ls.indexOf(lane), idx = cellIds(cell).indexOf(c.id);
      if (k === 'Tab' && grabbed) { grabbed = snapshot = null; ce.classList.remove('is-grabbed'); say(`${c.id} dropped. ${where(c)}`); return; }
      if (!k.startsWith('Arrow') && k !== ' ' && k !== 'Enter' && k !== 'Escape') return;
      e.preventDefault();
      if (!grabbed) {
        if (k === ' ') { grabbed = c.id; snapshot = cards.map(x => ({ ...x })); ce.classList.add('is-grabbed'); say(`${c.id} picked up. ${where(c)}. Use the arrow keys to move it, Space to drop, Escape to cancel.`); }
        else if (k === 'Enter') details(c);
        else if (k === 'ArrowUp' || k === 'ArrowDown') { // previous / next card in the same column, across lanes
          const col = $$(`.board-cell[data-col="${CSS.escape(cell.dataset.col)}"] .board-card`, inner).filter(x => !x.closest('[hidden]'));
          col[col.indexOf(ce) + (k === 'ArrowUp' ? -1 : 1)]?.focus();
        } else if (k === 'ArrowLeft' || k === 'ArrowRight') { // nearest card in the next non-empty column of this lane
          for (let i = ci + (k === 'ArrowLeft' ? -1 : 1); i >= 0 && i < columns.length; i += k === 'ArrowLeft' ? -1 : 1) {
            const t = $$('.board-card', cellAt(lane, i)); if (t.length) { t[Math.min(idx, t.length - 1)].focus(); break; }
          }
        }
        return;
      }
      if (k === ' ' || k === 'Enter') { grabbed = snapshot = null; ce.classList.remove('is-grabbed'); say(`${c.id} dropped. ${where(c)}`); return; }
      if (k === 'Escape') { cards = snapshot; grabbed = snapshot = null; render(); el(c.id)?.focus(); say(`Move cancelled. ${where(byId(c.id))}`); return; }
      let t;
      if (k === 'ArrowLeft' && ci > 0) t = target(cellAt(lane, ci - 1), idx);
      if (k === 'ArrowRight' && ci < columns.length - 1) t = target(cellAt(lane, ci + 1), idx);
      if (k === 'ArrowUp') t = idx > 0 ? target(cell, idx - 1) : lnI > 0 ? target(cellAt(ls[lnI - 1], ci), 1e9) : null;
      if (k === 'ArrowDown') t = idx < cellIds(cell).length - 1 ? target(cell, idx + 1) : lnI < ls.length - 1 ? target(cellAt(ls[lnI + 1], ci), 0) : null;
      if (!t) return;
      move(c, t.status, t.lane, t.before); say(where(c));
    });
    inner.addEventListener('dragstart', e => { const ce = e.target.closest('.board-card'); if (!ce) return; drag = ce.dataset.id; e.dataTransfer.setData('text/plain', drag); e.dataTransfer.effectAllowed = 'move'; requestAnimationFrame(() => ce.classList.add('is-dragging')); });
    inner.addEventListener('dragend', () => { drag = null; $$('.is-dragging, .drop-target', inner).forEach(x => x.classList.remove('is-dragging', 'drop-target')); });
    inner.addEventListener('dragover', e => { const cell = e.target.closest('.board-cell'); if (!cell || !drag) return; e.preventDefault(); $$('.drop-target', inner).forEach(x => x !== cell && x.classList.remove('drop-target')); cell.classList.add('drop-target'); });
    inner.addEventListener('drop', e => {
      const cell = e.target.closest('.board-cell'); if (!cell || !drag) return; e.preventDefault();
      const before = $$('.board-card', cell).find(x => x.dataset.id !== drag && e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2);
      const c = byId(drag); drag = null; move(c, cell.dataset.col, cell.closest('.board-lane').dataset.lane, before?.dataset.id); say(`${c.id} moved. ${where(c)}`);
    });
    render();
    return { get cards() { return cards.map(c => ({ ...c })); } };
  };
  const bd = $('#board-demo');
  bd && DS.board(bd, {
    columns: [{ key: 'todo', label: 'To do' }, { key: 'progress', label: 'In progress', limit: 3 }, { key: 'review', label: 'In review', limit: 3 }, { key: 'done', label: 'Done' }],
    cards: [
      ['DS-101', 'Design the checkout summary', 'todo', 'story', 'high', 'Ada Lovelace', 'Checkout', 5, ['ux']],
      ['DS-102', 'Card payment fails for amounts over 10 000', 'progress', 'bug', 'highest', 'Ada Lovelace', 'Checkout', 3],
      ['DS-103', 'Add VAT line to the receipt', 'review', 'task', 'medium', 'Ada Lovelace', 'Checkout', 2],
      ['DS-104', 'Welcome email with the first steps', 'progress', 'story', 'medium', 'Alan Turing', 'Onboarding', 3, ['email']],
      ['DS-105', 'Sign-up form forgets the phone number', 'todo', 'bug', 'high', 'Alan Turing', 'Onboarding', 1],
      ['DS-106', 'Product tour for new users', 'done', 'story', 'low', 'Alan Turing', 'Onboarding', 8],
      ['DS-107', 'Search results sorted by Norwegian rules (æ, ø, å)', 'progress', 'story', 'high', 'Grace Hopper', 'Search', 5, ['i18n']],
      ['DS-108', 'Index product descriptions', 'progress', 'task', 'medium', 'Grace Hopper', 'Search', 3],
      ['DS-109', 'Empty search shows an error', 'done', 'bug', 'medium', 'Grace Hopper', 'Search', 1],
      ['DS-110', 'Upgrade the build tools', 'todo', 'task', 'low', '', '', 2, ['tech debt']],
      ['DS-111', 'Filter search by category', 'todo', 'story', 'medium', '', 'Search', 5],
      ['DS-112', 'Accessibility review of the checkout', 'review', 'task', 'high', 'Margaret Hamilton', 'Checkout', 3, ['a11y']],
    ].map(([id, title, status, type, priority, assignee, epic, points, labels]) => ({ id, title, status, type, priority, assignee, epic, points, labels })),
  });

  /* --- generated, on-brand images (self-contained SVG) --- */
  const art = (i, w = 800, h = 600) => {
    const c = ['--primary', '--secondary', '--accent', '--extra1', '--extra2', '--primary-300', '--accent-300'].map(css);
    const a = c[i % 5], b = c[(i + 2) % 7], d = c[(i + 4) % 7];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * (0.2 + (i % 3) * 0.25)}" cy="${h * 0.32}" r="${h * 0.14}" fill="${d}" opacity=".9"/><path d="M0 ${h} L${w * 0.3} ${h * (0.45 + (i % 2) * 0.1)} L${w * 0.55} ${h * 0.75} L${w * 0.75} ${h * 0.5} L${w} ${h * 0.8} V${h}Z" fill="${c[1]}" opacity=".55"/><path d="M0 ${h} L${w * 0.25} ${h * 0.7} L${w * 0.6} ${h * 0.9} L${w} ${h * 0.65} V${h}Z" fill="${c[1]}" opacity=".8"/></svg>`;
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  };
  $$('img[data-art]').forEach(img => { img.src = art(+img.dataset.art); });
  const v = $('video[data-poster-art]'); v && (v.poster = art(3, 1280, 720));

  /* --- lightbox --- */
  const lb = $('#lightbox'); const gallery = $$('.media-card img[data-art]');
  let cur = 0;
  const show = i => { cur = (i + gallery.length) % gallery.length; const g = gallery[cur]; $('img', lb).src = g.src; $('img', lb).alt = g.alt; $('p', lb).textContent = g.closest('figure').querySelector('figcaption b')?.textContent || g.alt; };
  $$('.media-frame').forEach(f => f.addEventListener('click', () => { show(gallery.indexOf($('img', f))); lb.showModal(); }));
  lb?.querySelector('.lb-prev').addEventListener('click', () => show(cur - 1));
  lb?.querySelector('.lb-next').addEventListener('click', () => show(cur + 1));
  lb?.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });

  /* --- context menu on images (right click or Shift+F10 / ContextMenu key) --- */
  const ctx = $('#ctx-menu') || {}; let ctxImg;
  const openCtx = (img, x, y) => { ctxImg = img; ctx.hidden = false; const r = ctx.getBoundingClientRect(); ctx.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'; ctx.style.top = Math.min(y, innerHeight - r.height - 8) + 'px'; ctx.querySelector('button').focus(); };
  $$('.media-frame').forEach(f => {
    f.addEventListener('contextmenu', e => { e.preventDefault(); openCtx($('img', f), e.clientX, e.clientY); });
    f.addEventListener('keydown', e => { if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); const r = f.getBoundingClientRect(); openCtx($('img', f), r.left + 20, r.top + 20); } });
  });
  ctx.addEventListener?.('click', e => {
    const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return; ctx.hidden = true;
    if (a === 'open') { show(gallery.indexOf(ctxImg)); lb.showModal(); }
    if (a === 'download') { const l = document.createElement('a'); l.href = ctxImg.src; l.download = 'image.svg'; l.click(); }
    if (a === 'copy') { navigator.clipboard?.writeText(ctxImg.alt).catch(() => {}); DS.toast('Caption copied'); }
    if (a === 'info') DS.toast(`<b>${esc(ctxImg.alt)}</b><br>${ctxImg.naturalWidth}×${ctxImg.naturalHeight}px, SVG`);
  });
  ctx.addEventListener?.('keydown', e => { const b = $$('button', ctx), i = b.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length].focus(); } });

  /* --- dashboard charts (inline SVG, token colours) --- */
  const bar = $('#chart-bar');
  if (bar) {
    const d1 = [42, 55, 48, 62, 70, 66, 78, 74, 85, 80, 92, 98], d2 = [30, 38, 35, 44, 47, 50, 52, 58, 60, 63, 66, 72], m = 'JFMAMJJASOND';
    const W = 560, H = 220, P = 28, bw = (W - P) / 12;
    bar.innerHTML = [0, 25, 50, 75, 100].map(t => `<line x1="${P}" x2="${W}" y1="${H - 20 - t * 1.8}" y2="${H - 20 - t * 1.8}" stroke="var(--border)"/><text x="0" y="${H - 16 - t * 1.8}">${t}</text>`).join('') +
      d1.map((v, i) => `<rect x="${P + i * bw + 4}" y="${H - 20 - v * 1.8}" width="${bw / 2 - 4}" height="${v * 1.8}" rx="3" fill="var(--primary)"><title>${m[i]}: ${v}</title></rect><rect x="${P + i * bw + bw / 2}" y="${H - 20 - d2[i] * 1.8}" width="${bw / 2 - 4}" height="${d2[i] * 1.8}" rx="3" fill="var(--accent-600)"><title>${m[i]}: ${d2[i]}</title></rect><text x="${P + i * bw + bw / 2 - 3}" y="${H - 4}">${m[i]}</text>`).join('');
  }
  const line = $('#chart-line');
  if (line) {
    const d = [12, 18, 15, 24, 28, 26, 34, 39, 36, 44, 49, 55], W = 360, H = 180, pts = d.map((v, i) => [i * (W / 11), H - 10 - v * 2.6]);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' ');
    line.innerHTML = `<defs><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--extra1)" stop-opacity=".35"/><stop offset="1" stop-color="var(--extra1)" stop-opacity="0"/></linearGradient></defs><path d="${path} L${W} ${H} L0 ${H}Z" fill="url(#lg)"/><path d="${path}" fill="none" stroke="var(--extra1)" stroke-width="3" stroke-linejoin="round"/>${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--surface)" stroke="var(--extra1)" stroke-width="2"/>`).join('')}`;
  }
  const donut = $('#chart-donut');
  if (donut) {
    const parts = [[45, '--primary'], [25, '--accent-600'], [18, '--extra1'], [12, '--secondary']], r = 60, C = 2 * Math.PI * r; let off = 0;
    donut.innerHTML = parts.map(([p, c]) => { const s = `<circle r="${r}" cx="90" cy="90" fill="none" stroke="var(${c})" stroke-width="26" stroke-dasharray="${C * p / 100} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)"><title>${p}%</title></circle>`; off += C * p / 100; return s; }).join('') + `<text x="90" y="86" text-anchor="middle" style="font-size:24px;font-weight:700;fill:var(--text)">1 284</text><text x="90" y="106" text-anchor="middle">users</text>`;
  }
})();
