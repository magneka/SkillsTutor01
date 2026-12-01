import { pageText } from '../../lib/i18n/i18n.svelte';
import { toast } from '../../lib/stores/ui.svelte';
import { art } from '../../lib/components/Media/art';
import type { MediaVariant } from '../../lib/components/Media/MediaCard.svelte';
import type { MenuItem } from '../../lib/components/Media/ContextMenu.svelte';
import type { Spans } from '../../lib/components/Grid/Col.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

interface Card { key: string; caption: string; ratio?: string; variant?: MediaVariant; span: Spans }

export function createMediaPage() {
  const t = pageText('media', { nb, nn, en });
  const cards: Card[] = [
    { key: 'feature', caption: 'featureC', ratio: '16/9', span: { xs: 12, lg: 8 } },
    { key: 'portrait', caption: 'portraitC', ratio: '4/5', span: { xs: 12, sm: 6, lg: 4 } },
    { key: 'standard', caption: 'standardC', span: { xs: 12, sm: 6, lg: 4 } },
    { key: 'framed', caption: 'framedC', variant: 'framed', span: { xs: 12, sm: 6, lg: 4 } },
    { key: 'overlay', caption: 'overlayC', variant: 'overlay', span: { xs: 12, sm: 6, lg: 4 } },
    { key: 'square', caption: 'small', ratio: '1', variant: 'rounded', span: { xs: 6, lg: 3 } },
    { key: 'thumb', caption: 'small', ratio: '1', span: { xs: 6, lg: 3 } },
  ];
  // generated once from the live theme colours
  const srcs = cards.map((_, i) => art(i));
  let index = $state<number | null>(null);
  let menu = $state<{ x: number; y: number; i: number } | null>(null);
  const images = () => cards.map((c, i) => ({ src: srcs[i], alt: t(c.key), title: t(c.key) }));

  return {
    t, cards, srcs, poster: srcs[3],
    get images() { return images(); },
    get index() { return index; },
    setIndex(i: number | null) { index = i; },
    get menu() { return menu; },
    openMenu(x: number, y: number, i: number) { menu = { x, y, i }; },
    closeMenu() { menu = null; },
    get menuItems(): MenuItem[] {
      return [
        { id: 'open', label: t('open'), icon: 'external' }, { id: 'download', label: t('download'), icon: 'download' },
        { id: 'copy', label: t('copy'), icon: 'copy' }, { id: 'info', label: t('info'), icon: 'info' },
      ];
    },
    onMenuSelect(id: string) {
      if (!menu) return;
      const img = images()[menu.i];
      if (id === 'open') index = menu.i;
      if (id === 'download') { const a = document.createElement('a'); a.href = img.src; a.download = 'image.svg'; a.click(); }
      if (id === 'copy') { void navigator.clipboard?.writeText(img.title).catch(() => {}); toast.info(t('copied')); }
      if (id === 'info') toast.info(`${img.title} · SVG`);
    },
  };
}
