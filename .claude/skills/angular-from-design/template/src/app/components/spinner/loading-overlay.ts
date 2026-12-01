import { Component, effect, inject, input } from '@angular/core';
import { Spinner } from './spinner';
import { UiStore } from '../../store/ui.store';

/** Full-page overlay driven by the UI store; makes the page inert while visible. */
@Component({ selector: 'ds-loading-overlay', imports: [Spinner], templateUrl: './loading-overlay.html' })
export class LoadingOverlay {
  readonly pageId = input('page');
  protected readonly ui = inject(UiStore);

  constructor() {
    effect(() => {
      const visible = this.ui.overlay().visible;
      const page = document.getElementById(this.pageId()); if (!page) return;
      page.inert = visible;
      if (visible) page.setAttribute('aria-busy', 'true'); else page.removeAttribute('aria-busy');
    });
  }
}
