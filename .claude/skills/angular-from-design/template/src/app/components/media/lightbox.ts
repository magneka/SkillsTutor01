import { Component, ElementRef, computed, effect, input, output, viewChild } from '@angular/core';
import { Icon } from '../icon/icon';

export interface LightboxImage { src: string; alt: string; title: string }

/** Image viewer in a native <dialog>: arrow keys browse, Esc or backdrop click closes. */
@Component({ selector: 'ds-lightbox', imports: [Icon], templateUrl: './lightbox.html' })
export class Lightbox {
  readonly images = input.required<LightboxImage[]>();
  readonly index = input<number | null>(null);
  readonly labels = input({ previous: 'Previous image', next: 'Next image', close: 'Close', viewer: 'Image viewer' });
  readonly indexChange = output<number>();
  readonly closed = output<void>();
  protected readonly img = computed(() => { const i = this.index(); return i !== null ? this.images()[i] : null; });
  private readonly dialogRef = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const d = this.dialogRef().nativeElement, open = this.index() !== null;
      if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
    });
  }
  protected go(step: number): void { const i = this.index(); if (i !== null) this.indexChange.emit((i + step + this.images().length) % this.images().length); }
  protected onKey(e: KeyboardEvent): void { if (e.key === 'ArrowLeft') this.go(-1); if (e.key === 'ArrowRight') this.go(1); }
  protected onCancel(e: Event): void { e.preventDefault(); this.closed.emit(); }
  protected onBackdrop(e: MouseEvent): void { if (e.target === this.dialogRef().nativeElement) this.closed.emit(); }
}
