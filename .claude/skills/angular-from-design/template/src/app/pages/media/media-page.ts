import { Component, computed, inject, signal } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { UiStore } from '../../store/ui.store';
import { art } from '../../components/media/art';
import { MediaCard, type MediaVariant } from '../../components/media/media-card';
import { Lightbox } from '../../components/media/lightbox';
import { ContextMenu, type MenuItem } from '../../components/media/context-menu';
import { GRID, type Spans } from '../../components/grid/grid';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

interface Card { key: string; caption: string; ratio?: string; variant?: MediaVariant; span: Spans }

@Component({ selector: 'ds-media-page', imports: [MediaCard, Lightbox, ContextMenu, GRID, PageShell, Demo], templateUrl: './media-page.html' })
export class MediaPage {
  protected readonly t = pageText('media', { nb, nn, en });
  readonly #ui = inject(UiStore);
  protected readonly cards: Card[] = [
    { key: 'feature', caption: 'featureC', ratio: '16/9', span: { xs: 12, lg: 8 } },
    { key: 'portrait', caption: 'portraitC', ratio: '4/5', span: { xs: 12, sm: 6, lg: 4 } },
    { key: 'standard', caption: 'standardC', span: { xs: 12, sm: 6, lg: 4 } },
    { key: 'framed', caption: 'framedC', variant: 'framed', span: { xs: 12, sm: 6, lg: 4 } },
    { key: 'overlay', caption: 'overlayC', variant: 'overlay', span: { xs: 12, sm: 6, lg: 4 } },
    { key: 'square', caption: 'small', ratio: '1', variant: 'rounded', span: { xs: 6, lg: 3 } },
    { key: 'thumb', caption: 'small', ratio: '1', span: { xs: 6, lg: 3 } },
  ];
  /** Generated once from the live theme colours. */
  protected readonly srcs = this.cards.map((_, i) => art(i));
  protected readonly poster = this.srcs[3];
  protected readonly index = signal<number | null>(null);
  protected readonly menu = signal<{ x: number; y: number; i: number } | null>(null);
  protected readonly images = computed(() => this.cards.map((c, i) => ({ src: this.srcs[i], alt: this.t(c.key), title: this.t(c.key) })));
  protected readonly menuItems = computed<MenuItem[]>(() => [
    { id: 'open', label: this.t('open'), icon: 'external' }, { id: 'download', label: this.t('download'), icon: 'download' },
    { id: 'copy', label: this.t('copy'), icon: 'copy' }, { id: 'info', label: this.t('info'), icon: 'info' },
  ]);
  protected readonly labels = computed(() => ({ previous: this.t('prev'), next: this.t('next'), close: this.t('common:actions.close'), viewer: this.t('viewer') }));

  protected openMenu(p: { x: number; y: number }, i: number): void { this.menu.set({ ...p, i }); }
  protected onMenuSelect(id: string): void {
    const m = this.menu(); if (!m) return;
    const img = this.images()[m.i];
    if (id === 'open') this.index.set(m.i);
    if (id === 'download') { const a = document.createElement('a'); a.href = img.src; a.download = 'image.svg'; a.click(); }
    if (id === 'copy') { void navigator.clipboard?.writeText(img.title).catch(() => undefined); this.#ui.info(this.t('copied')); }
    if (id === 'info') this.#ui.info(`${img.title} · SVG`);
  }
}
