// Toasts in the design system's own .toast style. DS.toast(text, type) with type info | success | warning | danger.
// Server toasts (TempData) are rendered by <ds-toaster>; this module times them out and wires [data-toast] buttons.
import { $, $$, esc, icon } from './dom.js';

const ICON = { danger: 'alert', success: 'check' };

function arm(el, ms = 3500) {
  el.querySelector('[data-dismiss=toast]')?.addEventListener('click', () => el.remove());
  if (ms > 0) setTimeout(() => el.remove(), ms);
}

export function toast(text, type = 'info', ms = 3500) {
  const stack = $('.toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = ['toast', type !== 'info' && `toast-${type}`].filter(Boolean).join(' ');
  el.innerHTML = `${icon(ICON[type] || 'bell')}<div style="flex:1">${esc(text)}</div><button type="button" class="alert-close" data-dismiss="toast" aria-label="${esc(stack.dataset.closeLabel || 'Close')}">${icon('x')}</button>`;
  stack.prepend(el);
  arm(el, ms);
  return el;
}

export function init(root) {
  window.DS = Object.assign(window.DS || {}, { toast });
  $$('[data-toast-auto]', root).forEach((el) => arm(el));
  $$('[data-toast]', root).forEach((b) => b.addEventListener('click', () => toast(b.dataset.toast, b.dataset.type || 'info')));
}
