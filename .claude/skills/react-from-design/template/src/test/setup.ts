import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import '../i18n/i18n';

afterEach(() => cleanup());

// jsdom has no <dialog> support
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) { this.removeAttribute('open'); };
  Object.defineProperty(HTMLDialogElement.prototype, 'open', { get(this: HTMLDialogElement) { return this.hasAttribute('open'); }, configurable: true });
}
window.scrollTo = () => {};
