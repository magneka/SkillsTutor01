// Media gallery: click a card to open the lightbox (arrows, Esc), right click / ContextMenu key / Shift+F10 for the image menu.
import { $, $$ } from './dom.js';
import { toast } from './toast.js';

export function init(root) {
  const cards = $$('[data-media]', root);
  const lb = $('dialog[data-lightbox]', root), menu = $('[data-context-menu]', root);
  if (!cards.length) return;
  const images = cards.map((c) => { const img = $('img', c); return { src: img.src, alt: img.alt, title: $('figcaption b', c)?.textContent || img.alt }; });
  let index = 0, menuFor = -1;

  const show = (i) => {
    index = (i + images.length) % images.length;
    const im = images[index];
    Object.assign($('img', lb), { src: im.src, alt: im.alt });
    $('p', lb).textContent = im.title;
    if (!lb.open) lb.showModal();
  };
  if (lb) {
    $$('[data-lb]', lb).forEach((b) => b.addEventListener('click', () => (b.dataset.lb === 'close' ? lb.close() : show(index + Number(b.dataset.lb)))));
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(index - 1); if (e.key === 'ArrowRight') show(index + 1); });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  const closeMenu = () => { if (menu) menu.hidden = true; };
  const openMenu = (i, x, y) => {
    if (!menu) return;
    menuFor = i;
    menu.hidden = false;
    const r = menu.getBoundingClientRect();
    menu.style.left = `${Math.min(x, innerWidth - r.width - 8)}px`;
    menu.style.top = `${Math.min(y, innerHeight - r.height - 8)}px`;
    $('button', menu)?.focus();
  };
  cards.forEach((c, i) => {
    const btn = $('.media-frame', c);
    btn.addEventListener('click', () => show(i));
    btn.addEventListener('contextmenu', (e) => { if (!menu) return; e.preventDefault(); openMenu(i, e.clientX, e.clientY); });
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); const r = btn.getBoundingClientRect(); openMenu(i, r.left + 20, r.top + 20); }
    });
  });
  if (!menu) return;
  document.addEventListener('mousedown', (e) => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  menu.addEventListener('keydown', (e) => {
    const b = $$('button', menu), i = b.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length]?.focus(); }
  });
  const gallery = $('[data-media-gallery]', root);
  menu.addEventListener('click', (e) => {
    const id = e.target.closest('[data-menu-item]')?.dataset.menuItem, img = images[menuFor];
    if (!id || !img) return;
    closeMenu();
    if (id === 'open') show(menuFor);
    if (id === 'download') { const a = document.createElement('a'); a.href = img.src; a.download = 'image.svg'; a.click(); }
    if (id === 'copy') { navigator.clipboard?.writeText(img.title).catch(() => {}); toast(gallery?.dataset.copied || 'Copied'); }
    if (id === 'info') toast(`${img.title} · SVG`);
  });
}
