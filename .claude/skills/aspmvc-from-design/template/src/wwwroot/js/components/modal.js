// Native <dialog>: [data-modal-open=id] opens, [data-modal-close=result] closes with a result, Esc and backdrop click close.
// Focus returns to the opener (the browser does this for showModal()). data-closed-toast="… {r} …" toasts the result.
import { $$, fill } from './dom.js';
import { toast } from './toast.js';

export function open(d) { if (d && !d.open) d.showModal(); }
export function close(d, result) { if (d?.open) { d.dataset.result = result; d.close(result); } }

export function init(root) {
  $$('[data-modal-open]', root).forEach((b) => b.addEventListener('click', () => open(document.getElementById(b.dataset.modalOpen))));
  $$('dialog[data-modal]', root).forEach((d) => {
    $$('[data-modal-close]', d).forEach((b) => b.addEventListener('click', () => close(d, b.dataset.modalClose)));
    d.addEventListener('cancel', () => { d.dataset.result = 'escape'; });
    d.addEventListener('click', (e) => { if (e.target === d) close(d, 'escape'); });
    d.addEventListener('close', () => {
      if (d.dataset.closedToast) toast(fill(d.dataset.closedToast, { r: d.dataset.result || 'escape' }));
      delete d.dataset.result;
    });
    if (d.hasAttribute('data-open-on-load')) open(d);
  });
}
