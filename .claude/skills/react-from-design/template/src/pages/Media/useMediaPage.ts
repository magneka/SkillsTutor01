import { useCallback, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { usePageText } from '../../i18n/usePageText';
import { art } from '../../components/Media/art';
import type { MediaCardProps } from '../../components/Media/MediaCard';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

type Card = Pick<MediaCardProps, 'title' | 'caption' | 'ratio' | 'variant'> & { span: Record<string, number> };

export function useMediaPage() {
  const { t } = usePageText('media', { nb, nn, en });
  const cards: Card[] = [
    { title: t('feature'), caption: t('featureC'), ratio: '16/9', span: { xs: 12, lg: 8 } },
    { title: t('portrait'), caption: t('portraitC'), ratio: '4/5', span: { xs: 12, sm: 6, lg: 4 } },
    { title: t('standard'), caption: t('standardC'), span: { xs: 12, sm: 6, lg: 4 } },
    { title: t('framed'), caption: t('framedC'), variant: 'framed', span: { xs: 12, sm: 6, lg: 4 } },
    { title: t('overlay'), caption: t('overlayC'), variant: 'overlay', span: { xs: 12, sm: 6, lg: 4 } },
    { title: t('square'), caption: t('small'), ratio: '1', variant: 'rounded', span: { xs: 6, lg: 3 } },
    { title: t('thumb'), caption: t('small'), ratio: '1', span: { xs: 6, lg: 3 } },
  ];
  // generated once per mount from the live theme colours
  const srcs = useMemo(() => cards.map((_, i) => art(i)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const images = cards.map((c, i) => ({ src: srcs[i], alt: c.title, title: c.title }));
  const [index, setIndex] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; i: number } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const onMenuSelect = (id: string) => {
    if (!menu) return;
    const img = images[menu.i];
    if (id === 'open') setIndex(menu.i);
    if (id === 'download') { const a = document.createElement('a'); a.href = img.src; a.download = 'image.svg'; a.click(); }
    if (id === 'copy') { void navigator.clipboard?.writeText(img.title).catch(() => {}); toast.info(t('copied')); }
    if (id === 'info') toast.info(`${img.title} · SVG`);
  };
  const menuItems = [
    { id: 'open', label: t('open'), icon: 'external' as const }, { id: 'download', label: t('download'), icon: 'download' as const },
    { id: 'copy', label: t('copy'), icon: 'copy' as const }, { id: 'info', label: t('info'), icon: 'info' as const },
  ];
  return { t, cards, images, index, setIndex, menu, setMenu, closeMenu, onMenuSelect, menuItems, poster: srcs[3] };
}
