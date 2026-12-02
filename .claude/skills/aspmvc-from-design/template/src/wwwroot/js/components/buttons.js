// Button behaviours: [data-busy-ms] shows the loading state for a while; .btn-group[data-toggle] is a single-choice toggle.
import { $$ } from './dom.js';

export function busy(btn, ms) {
  btn.classList.add('is-loading');
  btn.setAttribute('aria-busy', 'true');
  setTimeout(() => { btn.classList.remove('is-loading'); btn.removeAttribute('aria-busy'); }, ms);
}

export function init(root) {
  $$('[data-busy-ms]', root).forEach((b) => b.addEventListener('click', () => busy(b, Number(b.dataset.busyMs) || 1500)));
  $$('.btn-group[data-toggle]', root).forEach((g) => {
    const btns = $$('.btn', g);
    btns.forEach((b) => b.addEventListener('click', () => btns.forEach((x) => {
      const on = x === b;
      x.setAttribute('aria-pressed', String(on));
      x.classList.toggle('btn-outline', !on);
    })));
  });
}
