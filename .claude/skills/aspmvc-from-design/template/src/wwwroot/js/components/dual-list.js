// Dual list selector (accumulator). The server renders the control; this module makes it work:
// click toggles, Shift+click selects a range, double-click or Enter moves, Space toggles, arrows/Home/End move the cursor
// (Shift extends), Ctrl/Cmd+A selects all, Delete removes, drag and drop between the lists, filters, add/remove (all), up/down.
// The chosen values are kept as hidden inputs named data-name, so they post with the form. A "change" event bubbles on every change.
import { $, $$, esc, fill } from './dom.js';

const other = (k) => (k === 'a' ? 'b' : 'a');

export function create(w) {
  const i18n = JSON.parse(w.dataset.i18n || '{}');
  const disabled = w.hasAttribute('data-disabled');
  const uid = $('.dl-a .dl-list', w).id.replace(/-a$/, '');
  const options = $$('[role=option]', w).map((li) => ({ value: li.dataset.value, label: li.textContent, fixed: li.hasAttribute('data-fixed'), i: Number(li.dataset.i), ariaDisabled: li.getAttribute('aria-disabled') === 'true' }))
    .sort((x, y) => x.i - y.i);
  const byValue = new Map(options.map((o) => [o.value, o]));
  const st = {
    value: $$('.dl-b [role=option]', w).map((li) => li.dataset.value),
    filter: { a: '', b: '' }, hl: { a: [], b: [] }, active: { a: null, b: null },
  };
  const fixed = (v) => !!byValue.get(v)?.fixed;
  const items = (k) => (k === 'a' ? options.filter((o) => !st.value.includes(o.value)) : st.value.map((v) => byValue.get(v)).filter(Boolean));
  const vis = (k) => { const f = st.filter[k].trim().toLowerCase(); return items(k).filter((o) => o.label.toLowerCase().includes(f)); };
  const visHl = (k) => st.hl[k].filter((v) => vis(k).some((o) => o.value === v));
  const optId = (v) => `${uid}-o${byValue.get(v).i}`;
  const names = { a: $('.dl-a .dl-head span', w).textContent, b: $('.dl-b .dl-head span', w).textContent };
  const live = $('[aria-live]', w);

  const changed = (announce) => {
    if (announce) live.textContent = announce;
    const box = $('.dl-values', w), name = w.dataset.name;
    if (name) box.innerHTML = st.value.map((v) => `<input type="hidden" name="${esc(name)}" value="${esc(v)}">`).join('');
    render();
    w.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const move = (k, all = false, only) => {
    const sel = only ?? visHl(k);
    const pick = vis(k).filter((o) => !fixed(o.value) && (all || sel.includes(o.value))).map((o) => o.value);
    if (!pick.length) return;
    const t = other(k);
    st.value = k === 'a' ? [...st.value, ...pick] : st.value.filter((v) => !pick.includes(v));
    st.hl = { [k]: [], [t]: pick };
    st.active = { [k]: null, [t]: pick[0] };
    st.filter[t] = '';
    changed(fill(pick.length === 1 ? i18n.movedOne : i18n.movedOther, { n: pick.length, list: names[t] }));
  };
  const reorder = (d) => {
    const arr = [...st.value], sel = st.hl.b.filter((v) => arr.includes(v));
    const idx = arr.map((v, i) => (sel.includes(v) ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return;
    (d < 0 ? idx : idx.reverse()).forEach((i) => { const j = i + d; if (j >= 0 && j < arr.length && !sel.includes(arr[j])) [arr[i], arr[j]] = [arr[j], arr[i]]; });
    st.value = arr;
    changed(d < 0 ? i18n.movedUp : i18n.movedDown);
  };
  const toggle = (k, v) => { st.hl[k] = st.hl[k].includes(v) ? st.hl[k].filter((x) => x !== v) : [...st.hl[k], v]; };

  function render() {
    for (const k of ['a', 'b']) {
      const ul = $(`.dl-${k} .dl-list`, w), list = vis(k), total = items(k).length;
      const a = st.active[k] && list.some((o) => o.value === st.active[k]) ? st.active[k] : null;
      ul.innerHTML = list.length ? list.map((o) => `<li id="${optId(o.value)}" role="option" aria-selected="${st.hl[k].includes(o.value)}"${o.ariaDisabled ? ' aria-disabled="true"' : ''} data-value="${esc(o.value)}"${a === o.value ? ' class="active"' : ''}${!disabled && !o.fixed ? ' draggable="true"' : ''}>${esc(o.label)}</li>`).join('')
        : `<li class="dl-empty" role="presentation">${esc(st.filter[k] ? i18n.noMatches : i18n.noItems)}</li>`;
      if (a) ul.setAttribute('aria-activedescendant', optId(a)); else ul.removeAttribute('aria-activedescendant');
      $(`.dl-${k} .dl-count`, w).textContent = list.length === total ? total : `${list.length} / ${total}`;
    }
    const movable = (k) => vis(k).some((o) => !fixed(o.value));
    const off = { add: !visHl('a').length, addAll: !movable('a'), remove: !visHl('b').some((v) => !fixed(v)), removeAll: !movable('b'),
      up: !st.hl.b.some((v) => st.value.includes(v)), down: !st.hl.b.some((v) => st.value.includes(v)) };
    $$('[data-dl]', w).forEach((b) => { b.disabled = disabled || off[b.dataset.dl]; });
  }

  for (const k of ['a', 'b']) {
    const ul = $(`.dl-${k} .dl-list`, w), filter = $(`.dl-${k} .dl-filter`, w);
    filter.addEventListener('input', () => { st.filter[k] = filter.value; render(); });
    ul.addEventListener('click', (e) => {
      const li = e.target.closest('[role=option]'); if (!li || disabled) return;
      const v = li.dataset.value, a = st.active[k];
      if (e.shiftKey && a) {
        const list = vis(k).map((o) => o.value), [x, y] = [list.indexOf(a), list.indexOf(v)].sort((p, q) => p - q);
        st.hl[k] = [...new Set([...st.hl[k], ...list.slice(x, y + 1)])];
      } else toggle(k, v);
      st.active[k] = v;
      render();
    });
    ul.addEventListener('dblclick', (e) => { const li = e.target.closest('[role=option]'); if (li && !disabled) move(k, false, [li.dataset.value]); });
    ul.addEventListener('focus', () => { if (!st.active[k] && vis(k).length) { st.active[k] = vis(k)[0].value; render(); } });
    ul.addEventListener('keydown', (e) => {
      const list = vis(k).map((o) => o.value);
      if (!list.length || disabled) return;
      const i = st.active[k] ? list.indexOf(st.active[k]) : -1;
      const go = (n) => {
        const v = list[Math.max(0, Math.min(list.length - 1, n))];
        st.active[k] = v;
        if (e.shiftKey && !st.hl[k].includes(v)) st.hl[k] = [...st.hl[k], v];
        render();
        document.getElementById(optId(v))?.scrollIntoView?.({ block: 'nearest' });
      };
      if (e.key === 'ArrowDown') go(i + 1);
      else if (e.key === 'ArrowUp') go(i - 1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(list.length - 1);
      else if (e.key === ' ' && st.active[k]) { toggle(k, st.active[k]); render(); }
      else if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey)) { st.hl[k] = list; render(); }
      else if (e.key === 'Enter' || (k === 'b' && (e.key === 'Delete' || e.key === 'Backspace'))) {
        const sel = visHl(k);
        move(k, false, sel.length ? sel : st.active[k] ? [st.active[k]] : []);
      } else return;
      e.preventDefault();
    });
    ul.addEventListener('dragstart', (e) => {
      const li = e.target.closest('[role=option]'); if (!li) return;
      const v = li.dataset.value, sel = st.hl[k].includes(v) ? visHl(k) : [v];
      e.dataTransfer.setData('text/plain', `${uid}|${k}|${JSON.stringify(sel)}`);
      e.dataTransfer.effectAllowed = 'move';
    });
    ul.addEventListener('dragover', (e) => { if (!disabled) { e.preventDefault(); ul.classList.add('dl-over'); } });
    ul.addEventListener('dragleave', () => ul.classList.remove('dl-over'));
    ul.addEventListener('drop', (e) => {
      e.preventDefault(); ul.classList.remove('dl-over');
      const src = e.dataTransfer.getData('text/plain');
      if (src.startsWith(`${uid}|${other(k)}|`)) move(other(k), false, JSON.parse(src.split('|').slice(2).join('|')));
    });
  }
  const actions = { add: () => move('a'), addAll: () => move('a', true), remove: () => move('b'), removeAll: () => move('b', true), up: () => reorder(-1), down: () => reorder(1) };
  $$('[data-dl]', w).forEach((b) => b.addEventListener('click', () => actions[b.dataset.dl]?.()));
  render();
  return { get value() { return [...st.value]; } };
}

export function init(root) {
  $$('[data-dual-list]', root).forEach((w) => { w.dualList = create(w); });
}
