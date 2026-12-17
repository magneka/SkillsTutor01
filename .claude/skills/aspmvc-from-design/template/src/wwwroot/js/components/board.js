// Board with swimlanes ([data-board], rendered by <ds-board>). The server owns the board (session store) and renders it;
// this module adds the interaction and swaps in the re-rendered board after every change:
//  - drag and drop between columns and lanes (dropping in another lane changes the grouped field)
//  - keyboard on a card: arrows move focus; Space picks it up, arrows move it (left/right = column, up/down = order, then lane),
//    Space drops, Esc cancels (the server restores its snapshot), Enter or a click opens the details dialog with "move to" buttons
//  - filter and group-by without reloading, lanes collapse at once (the server is told in the background)
//  - aria-live announcements, focus follows the card.
// Requests run one after the other (a queue), so fast key presses always act on the latest board.
import { $, $$, fill } from './dom.js';
import { open, close } from './modal.js';
import { toast } from './toast.js';

function setup(board) {
  const T = board.dataset, action = T.action;
  const live = $('[aria-live]', board), say = (s) => { live.textContent = s; };
  const dlg = $('[data-board-dialog]', board);
  const input = $('.board-toolbar input[type=search]', board), select = $('.board-toolbar select', board);
  const card = (id) => $(`.board-inner .board-card[data-id="${CSS.escape(id)}"]`, board);
  const ids = (cell) => $$('.board-card', cell).map((e) => e.dataset.id);
  let grabbed = null, snapped = false, drag = null, openId = null, timer = 0, queue = Promise.resolve();

  const run = (task) => (queue = queue.then(task).catch((e) => toast(e.message, 'danger')));
  const swap = (html) => {
    const next = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-board]');
    if (!next) return;
    $('.board-inner', board).replaceWith($('.board-inner', next));
    for (const sel of ['[data-board-count]', '[data-board-collapse]', '[data-board-details]']) $(sel, board).replaceWith($(sel, next));
    board.dataset.group = next.dataset.group;
    if (grabbed) card(grabbed)?.classList.add('is-grabbed');
  };
  const request = async (url, init = {}) => {
    const res = await fetch(url, { ...init, headers: { 'X-Requested-With': 'fetch' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (res.status !== 204) swap(await res.text());
  };
  const post = (path, data) => {
    const body = new FormData(document.getElementById(T.form)); // antiforgery token
    for (const [k, v] of Object.entries(data)) if (v != null) body.append(k, String(v));
    return request(action + path, { method: 'POST', body });
  };

  // "In progress, Ada Lovelace, position 2 of 3"
  const where = (id) => {
    const c = card(id);
    if (!c) return '';
    const cell = c.closest('.board-cell'), lane = c.closest('.board-lane'), here = ids(cell);
    const col = $$('.board-head .board-col-head > span:first-child', board)[$$('.board-cell', lane).indexOf(cell)]?.textContent || '';
    return fill(T.tPosition, { col, lane: T.group ? `, ${lane.getAttribute('aria-label')}` : '', n: here.indexOf(id) + 1, total: here.length });
  };
  const focusAndSay = (id, text) => { card(id)?.focus(); say(text); };

  // Where a grabbed card goes for an arrow key: { status, lane, before } or null (edge of the board)
  const target = (id, k) => {
    const c = card(id);
    if (!c) return null;
    const cell = c.closest('.board-cell'), lane = c.closest('.board-lane'), cells = $$('.board-cell', lane), ci = cells.indexOf(cell);
    const lanes = $$('.board-inner .board-lane', board).filter((l) => !$('.board-row', l).hidden), li = lanes.indexOf(lane);
    const here = ids(cell), idx = here.indexOf(id), others = (cl) => ids(cl).filter((x) => x !== id);
    const at = (l) => $$('.board-cell', l)[ci];
    const to = (cl, before) => ({ status: cl.dataset.col, lane: cl.closest('.board-lane').dataset.lane, before });
    if (k === 'ArrowLeft') return ci > 0 ? to(cells[ci - 1], others(cells[ci - 1])[idx]) : null;
    if (k === 'ArrowRight') return ci < cells.length - 1 ? to(cells[ci + 1], others(cells[ci + 1])[idx]) : null;
    if (k === 'ArrowUp') return idx > 0 ? to(cell, here[idx - 1]) : li > 0 ? to(at(lanes[li - 1])) : null;
    // down: first within the cell, then to the top of the same column in the next lane
    if (k === 'ArrowDown') return idx < here.length - 1 ? to(cell, others(cell)[idx + 1]) : li >= 0 && li < lanes.length - 1 ? to(at(lanes[li + 1]), ids(at(lanes[li + 1]))[0]) : null;
    return null;
  };

  const details = (id) => {
    const tpl = $(`template[data-card="${CSS.escape(id)}"]`, board);
    if (!tpl) return;
    const frag = tpl.content.cloneNode(true);
    openId = id;
    dlg.returnValue = '';
    $('.modal-header h2', dlg).textContent = tpl.dataset.title;
    dlg.setAttribute('aria-label', tpl.dataset.title);
    $('.modal-body', dlg).replaceChildren($('.board-details', frag));
    $('.modal-footer', dlg).replaceChildren(...$('[data-footer]', frag).childNodes);
    open(dlg);
  };
  dlg.addEventListener('close', () => { if (dlg.returnValue !== 'move' && openId) card(openId)?.focus(); });

  // lanes: toggle at once, tell the server in the background (it answers 204)
  const setLane = (lane, isOpen) => { $('.board-lane-head button', lane)?.setAttribute('aria-expanded', String(isOpen)); $('.board-row', lane).hidden = !isOpen; };
  const syncCollapseAll = () => {
    const bs = $$('.board-lane-head button', board), all = bs.length > 0 && bs.every((b) => b.getAttribute('aria-expanded') === 'false');
    const cb = $('[data-board-collapse]', board);
    cb.textContent = all ? T.tExpandAll : T.tCollapseAll;
    cb.value = String(!all);
  };

  board.addEventListener('click', (e) => {
    const lb = e.target.closest('.board-lane-head button'), cb = e.target.closest('[data-board-collapse]');
    const ce = e.target.closest('.board-inner .board-card'), mv = e.target.closest('[data-move-to]');
    if (lb) {
      e.preventDefault();
      const lane = lb.closest('.board-lane');
      setLane(lane, lb.getAttribute('aria-expanded') !== 'true');
      syncCollapseAll();
      run(() => post('/lane', { lane: lane.dataset.lane }));
    } else if (cb) {
      e.preventDefault();
      const all = cb.value === 'true';
      $$('.board-inner .board-lane', board).forEach((l) => setLane(l, !all));
      syncCollapseAll();
      run(() => post('/collapse', { all }));
    } else if (mv && openId) {
      // read the open card before closing the dialog
      const id = openId, status = mv.dataset.moveTo, lane = $(`template[data-card="${CSS.escape(id)}"]`, board)?.dataset.lane ?? null;
      close(dlg, 'move');
      run(async () => { await post('/move', { id, status, lane }); focusAndSay(id, fill(T.tMoved, { id, where: where(id) })); });
    } else if (ce && !grabbed) details(ce.dataset.id);
  });

  board.addEventListener('keydown', (e) => {
    const ce = e.target.closest?.('.board-inner .board-card');
    if (!ce) return;
    const id = ce.dataset.id, k = e.key;
    if (k === 'Tab' && grabbed) {
      grabbed = null;
      run(() => { card(id)?.classList.remove('is-grabbed'); say(fill(T.tDropped, { id, where: where(id) })); });
      return;
    }
    if (!k.startsWith('Arrow') && k !== ' ' && k !== 'Enter' && k !== 'Escape') return;
    e.preventDefault();
    if (!grabbed) {
      if (k === ' ') {
        grabbed = id;
        ce.classList.add('is-grabbed');
        run(() => { snapped = false; say(fill(T.tPickedUp, { id, where: where(id) })); });
      } else if (k === 'Enter') details(id);
      else if (k === 'ArrowUp' || k === 'ArrowDown') { // previous / next card in this column, across open lanes
        const col = $$(`.board-inner .board-cell[data-col="${CSS.escape(ce.closest('.board-cell').dataset.col)}"] .board-card`, board).filter((x) => !x.closest('[hidden]'));
        col[col.indexOf(ce) + (k === 'ArrowUp' ? -1 : 1)]?.focus();
      } else if (k === 'ArrowLeft' || k === 'ArrowRight') { // nearest card in the next non-empty column of this lane
        const cells = $$('.board-cell', ce.closest('.board-lane')), d = k === 'ArrowLeft' ? -1 : 1, idx = ids(ce.closest('.board-cell')).indexOf(id);
        for (let i = cells.indexOf(ce.closest('.board-cell')) + d; i >= 0 && i < cells.length; i += d) {
          const t = $$('.board-card', cells[i]);
          if (t.length) { t[Math.min(idx, t.length - 1)].focus(); break; }
        }
      }
      return;
    }
    if (k === ' ' || k === 'Enter') {
      grabbed = null;
      run(() => { card(id)?.classList.remove('is-grabbed'); say(fill(T.tDropped, { id, where: where(id) })); });
      return;
    }
    if (k === 'Escape') {
      grabbed = null;
      run(async () => {
        if (snapped) await post('/cancel', {});
        snapped = false;
        card(id)?.classList.remove('is-grabbed');
        focusAndSay(id, fill(T.tCancelled, { where: where(id) }));
      });
      return;
    }
    run(async () => {
      const t = target(id, k);
      if (!t) return;
      await post('/move', { id, ...t, snapshot: !snapped });
      snapped = true;
      focusAndSay(id, where(id));
    });
  });

  // drag and drop
  board.addEventListener('dragstart', (e) => {
    const ce = e.target.closest?.('.board-inner .board-card');
    if (!ce) return;
    drag = ce.dataset.id;
    e.dataTransfer.setData('text/plain', drag);
    e.dataTransfer.effectAllowed = 'move';
    requestAnimationFrame(() => ce.classList.add('is-dragging'));
  });
  board.addEventListener('dragend', () => { drag = null; $$('.is-dragging, .drop-target', board).forEach((x) => x.classList.remove('is-dragging', 'drop-target')); });
  board.addEventListener('dragover', (e) => {
    const cell = e.target.closest?.('.board-cell');
    if (!cell || !drag) return;
    e.preventDefault();
    $$('.drop-target', board).forEach((x) => x !== cell && x.classList.remove('drop-target'));
    cell.classList.add('drop-target');
  });
  board.addEventListener('drop', (e) => {
    const cell = e.target.closest?.('.board-cell');
    if (!cell || !drag) return;
    e.preventDefault();
    const id = drag, before = $$('.board-card', cell).find((x) => x.dataset.id !== id && e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2)?.dataset.id;
    const to = { status: cell.dataset.col, lane: cell.closest('.board-lane').dataset.lane, before };
    drag = null;
    cell.classList.remove('drop-target');
    run(async () => { await post('/move', { id, ...to }); focusAndSay(id, fill(T.tMoved, { id, where: where(id) })); });
  });

  // filter and group-by: the toolbar is a GET form; fetch the board instead of reloading the page
  const refresh = () => run(() => request(`${action}?${new URLSearchParams({ q: input.value, group: select.value })}`));
  $('.board-toolbar', board).addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); refresh(); });
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(refresh, 200); });
  select.addEventListener('change', refresh);
}

export function init(root) {
  $$('[data-board]', root).forEach(setup);
}
