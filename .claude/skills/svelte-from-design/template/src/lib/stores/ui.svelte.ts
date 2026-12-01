/** Full-page loading overlay (spinner page) and toast notifications. */
class UiStore {
  overlay = $state({ visible: false, text: '' });
  showOverlay(text: string) { this.overlay = { visible: true, text }; }
  hideOverlay() { this.overlay.visible = false; }
}
export const ui = new UiStore();

export type ToastType = 'info' | 'success' | 'warning' | 'danger';
export interface ToastItem { id: number; text: string; type: ToastType }

class ToastStore {
  items = $state<ToastItem[]>([]);
  #next = 1;
  show(text: string, type: ToastType = 'info', ms = 3500) {
    const id = this.#next++;
    this.items = [...this.items, { id, text, type }];
    if (ms > 0) setTimeout(() => this.dismiss(id), ms);
    return id;
  }
  dismiss(id: number) { this.items = this.items.filter((x) => x.id !== id); }
}
export const toasts = new ToastStore();

/** toast.success('Saved') – shown with the design system's own .toast styles (see Toaster.svelte). */
export const toast = {
  info: (text: string) => toasts.show(text, 'info'),
  success: (text: string) => toasts.show(text, 'success'),
  warning: (text: string) => toasts.show(text, 'warning'),
  error: (text: string) => toasts.show(text, 'danger'),
};
