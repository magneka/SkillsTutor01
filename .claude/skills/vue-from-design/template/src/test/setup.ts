import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/vue';
import { afterEach, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import '../i18n/i18n';

// A fresh store for every test (components and composables use the active Pinia).
beforeEach(() => setActivePinia(createPinia()));
afterEach(() => cleanup());

// jsdom has no <dialog> support
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) { this.removeAttribute('open'); };
  Object.defineProperty(HTMLDialogElement.prototype, 'open', { get(this: HTMLDialogElement) { return this.hasAttribute('open'); }, configurable: true });
}
window.scrollTo = () => {};
