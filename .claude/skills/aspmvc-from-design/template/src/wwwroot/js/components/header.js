// Top menu: dropdown groups, hamburger on small screens, Escape/outside click closes, search toast, language switch.
import { $, $$, fill } from './dom.js';
import { toast } from './toast.js';

export function init(root) {
  $$('.main-nav', root).forEach((nav) => {
    const groups = $$('.has-sub > .nav-link', nav);
    const closeAll = (except) => groups.forEach((b) => b !== except && b.setAttribute('aria-expanded', 'false'));
    groups.forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = b.getAttribute('aria-expanded') !== 'true';
      closeAll(b);
      b.setAttribute('aria-expanded', String(open));
    }));
    document.addEventListener('click', (e) => { if (!nav.contains(e.target)) closeAll(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  });
  const toggle = $('.nav-toggle', root), mainNav = $('#main-nav', root);
  toggle?.addEventListener('click', () => {
    const open = !mainNav.classList.contains('open');
    mainNav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  });
  $$('form[data-search-toast]', root).forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    toast(fill(f.dataset.searchToast, { q: f.elements.q.value || '…' }));
  }));
  $$('form[data-lang-switch] select', root).forEach((s) => s.addEventListener('change', () => s.form.submit()));
  $$('a[data-noop]', root).forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
}
