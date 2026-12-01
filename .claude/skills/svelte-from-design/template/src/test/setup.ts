import '@testing-library/jest-dom/vitest';
import '../lib/i18n/i18n.svelte';

// jsdom has no <dialog> support
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) { this.removeAttribute('open'); };
  Object.defineProperty(HTMLDialogElement.prototype, 'open', { get(this: HTMLDialogElement) { return this.hasAttribute('open'); }, configurable: true });
}
window.scrollTo = () => {};
