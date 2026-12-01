import { Injectable, signal } from '@angular/core';

export type ToastType = 'info' | 'success' | 'warning' | 'danger';
export interface ToastItem { id: number; text: string; type: ToastType }

/** Full-page loading overlay (spinner page) and toast notifications (shown by <ds-toaster> with the design system's own .toast styles). */
@Injectable({ providedIn: 'root' })
export class UiStore {
  readonly overlay = signal({ visible: false, text: '' });
  readonly toasts = signal<ToastItem[]>([]);
  #next = 1;

  showOverlay(text: string): void { this.overlay.set({ visible: true, text }); }
  hideOverlay(): void { this.overlay.update((o) => ({ ...o, visible: false })); }

  toast(text: string, type: ToastType = 'info', ms = 3500): number {
    const id = this.#next++;
    this.toasts.update((list) => [...list, { id, text, type }]);
    if (ms > 0) setTimeout(() => this.dismiss(id), ms);
    return id;
  }
  dismiss(id: number): void { this.toasts.update((list) => list.filter((x) => x.id !== id)); }

  info(text: string): number { return this.toast(text, 'info'); }
  success(text: string): number { return this.toast(text, 'success'); }
  warning(text: string): number { return this.toast(text, 'warning'); }
  error(text: string): number { return this.toast(text, 'danger'); }
}
