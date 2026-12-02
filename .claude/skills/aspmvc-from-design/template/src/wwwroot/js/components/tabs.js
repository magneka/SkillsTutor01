// WAI-ARIA tabs: click, arrow keys, Home/End; disabled tabs are skipped.
import { $$ } from './dom.js';

export function init(root) {
  $$('[data-tabs]', root).forEach((w) => {
    const tabs = $$('[role=tab]', w).filter((t) => t.closest('[data-tabs]') === w);
    const enabled = () => tabs.filter((t) => t.getAttribute('aria-disabled') !== 'true');
    const select = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      tab.focus();
    };
    tabs.forEach((t) => t.addEventListener('click', () => { if (t.getAttribute('aria-disabled') !== 'true') select(t); }));
    w.querySelector('[role=tablist]')?.addEventListener('keydown', (e) => {
      const list = enabled(), i = list.indexOf(document.activeElement);
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step) select(list[(i + step + list.length) % list.length]);
      else if (e.key === 'Home') select(list[0]);
      else if (e.key === 'End') select(list[list.length - 1]);
      else return;
      e.preventDefault();
    });
  });
}
