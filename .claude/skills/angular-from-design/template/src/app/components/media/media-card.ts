import { Component, input, output } from '@angular/core';

export type MediaVariant = 'default' | 'framed' | 'overlay' | 'rounded';

/** Image with caption, hover zoom, click-to-open (lightbox) and a context menu (right click, ContextMenu key or Shift+F10). */
@Component({ selector: 'ds-media-card', templateUrl: './media-card.html' })
export class MediaCard {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  readonly heading = input.required<string>();
  readonly caption = input<string>();
  /** CSS aspect ratio, e.g. "16/9", "4/5", "1" */
  readonly ratio = input<string>();
  readonly variant = input<MediaVariant>('default');
  readonly openLabel = input('Open image');
  readonly opened = output<void>();
  /** x/y in viewport pixels. */
  readonly menu = output<{ x: number; y: number }>();

  protected onContext(e: MouseEvent): void { e.preventDefault(); this.menu.emit({ x: e.clientX, y: e.clientY }); }
  protected onKey(e: KeyboardEvent): void {
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
      e.preventDefault();
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      this.menu.emit({ x: r.left + 20, y: r.top + 20 });
    }
  }
}
