import { defineStore } from 'pinia';

export type ToastType = 'info' | 'success' | 'warning' | 'danger';
export interface ToastItem { id: number; text: string; type: ToastType }

let nextId = 1;

/** Full-page loading overlay (spinner page) and toast notifications. */
export const useUiStore = defineStore('ui', {
  state: () => ({ overlay: { visible: false, text: '' }, toasts: [] as ToastItem[] }),
  actions: {
    showOverlay(text: string) { this.overlay = { visible: true, text }; },
    hideOverlay() { this.overlay.visible = false; },
    showToast(text: string, type: ToastType = 'info', ms = 3500) {
      const id = nextId++;
      this.toasts.push({ id, text, type });
      if (ms > 0) setTimeout(() => this.dismissToast(id), ms);
      return id;
    },
    dismissToast(id: number) { this.toasts = this.toasts.filter((x) => x.id !== id); },
  },
});

/** toast.success('Saved') – shown with the design system's own .toast styles (see components/Panels/Toaster.vue). */
export const toast = {
  info: (text: string) => useUiStore().showToast(text, 'info'),
  success: (text: string) => useUiStore().showToast(text, 'success'),
  warning: (text: string) => useUiStore().showToast(text, 'warning'),
  error: (text: string) => useUiStore().showToast(text, 'danger'),
};
