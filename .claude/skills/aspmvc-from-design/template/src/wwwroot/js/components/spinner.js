// Page overlay: DS.overlay.show(text) / hide(). While visible the page (#page) is inert and aria-busy.
import { $, $$, esc } from './dom.js';
import { toast } from './toast.js';

export const overlay = {
  show(text = '') {
    const o = $('[data-overlay]'), page = $('#page');
    if (!o) return;
    o.innerHTML = `<span class="spinner spinner-lg" role="status" aria-label="${esc(text)}"></span><span class="overlay-text">${esc(text)}</span>`;
    o.classList.add('show');
    o.setAttribute('aria-hidden', 'false');
    if (page) { page.inert = true; page.setAttribute('aria-busy', 'true'); }
  },
  hide() {
    const o = $('[data-overlay]'), page = $('#page');
    if (!o) return;
    o.classList.remove('show');
    o.setAttribute('aria-hidden', 'true');
    o.innerHTML = '';
    if (page) { page.inert = false; page.removeAttribute('aria-busy'); }
  },
};

export function init(root) {
  window.DS = Object.assign(window.DS || {}, { overlay });
  $$('[data-overlay-demo]', root).forEach((b) => b.addEventListener('click', () => {
    overlay.show(b.dataset.overlayText);
    setTimeout(() => { overlay.hide(); if (b.dataset.doneToast) toast(b.dataset.doneToast, 'success'); }, Number(b.dataset.overlayDemo) || 2000);
  }));
}
