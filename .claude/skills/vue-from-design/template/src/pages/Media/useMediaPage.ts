import { computed, ref } from 'vue';
import { usePageText } from '../../i18n/usePageText';
import { art } from '../../components/Media/art';
import type { MenuItem } from '../../components/Media/ContextMenu.vue';
import type { ColSpans } from '../../components/Grid/grid';
import { toast } from '../../stores/ui/ui';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

interface Card { key: string; caption: string; ratio?: string; variant?: 'default' | 'framed' | 'overlay' | 'rounded'; span: ColSpans }

const CARDS: Card[] = [
  { key: 'feature', caption: 'featureC', ratio: '16/9', span: { xs: 12, lg: 8 } },
  { key: 'portrait', caption: 'portraitC', ratio: '4/5', span: { xs: 12, sm: 6, lg: 4 } },
  { key: 'standard', caption: 'standardC', span: { xs: 12, sm: 6, lg: 4 } },
  { key: 'framed', caption: 'framedC', variant: 'framed', span: { xs: 12, sm: 6, lg: 4 } },
  { key: 'overlay', caption: 'overlayC', variant: 'overlay', span: { xs: 12, sm: 6, lg: 4 } },
  { key: 'square', caption: 'small', ratio: '1', variant: 'rounded', span: { xs: 6, lg: 3 } },
  { key: 'thumb', caption: 'small', ratio: '1', span: { xs: 6, lg: 3 } },
];

export function useMediaPage() {
  const { t } = usePageText('media', { nb, nn, en });
  // generated once per mount from the live theme colours
  const srcs = CARDS.map((_, i) => art(i));
  const cards = computed(() => CARDS.map((c, i) => ({ ...c, title: t(c.key), caption: t(c.caption), src: srcs[i] })));
  const images = computed(() => cards.value.map((c) => ({ src: c.src, alt: c.title, title: c.title })));
  const index = ref<number | null>(null);
  const menu = ref<{ x: number; y: number; i: number } | null>(null);
  const onMenuSelect = (id: string) => {
    if (!menu.value) return;
    const i = menu.value.i, img = images.value[i];
    if (id === 'open') index.value = i;
    if (id === 'download') { const a = document.createElement('a'); a.href = img.src; a.download = 'image.svg'; a.click(); }
    if (id === 'copy') { void navigator.clipboard?.writeText(img.title).catch(() => {}); toast.info(t('copied')); }
    if (id === 'info') toast.info(`${img.title} · SVG`);
  };
  const menuItems = computed<MenuItem[]>(() => [
    { id: 'open', label: t('open'), icon: 'external' }, { id: 'download', label: t('download'), icon: 'download' },
    { id: 'copy', label: t('copy'), icon: 'copy' }, { id: 'info', label: t('info'), icon: 'info' },
  ]);
  return { t, cards, images, index, menu, onMenuSelect, menuItems, poster: srcs[3] };
}
