// Dismissible alerts.
import { $$ } from './dom.js';

export function init(root) {
  $$('[data-dismiss=alert]', root).forEach((b) => b.addEventListener('click', () => b.closest('.alert')?.remove()));
}
