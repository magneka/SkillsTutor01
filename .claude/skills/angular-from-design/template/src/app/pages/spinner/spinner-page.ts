import { Component, inject, signal } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { UiStore } from '../../store/ui.store';
import { Spinner } from '../../components/spinner/spinner';
import { Button } from '../../components/buttons/button';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-spinner-page', imports: [Spinner, Button, PageShell, Demo], templateUrl: './spinner-page.html' })
export class SpinnerPage {
  protected readonly t = pageText('spinner', { nb, nn, en });
  protected readonly busy = signal(false);
  readonly #ui = inject(UiStore);
  protected overlay(): void {
    this.#ui.showOverlay(this.t('overlayText'));
    setTimeout(() => { this.#ui.hideOverlay(); this.#ui.success(this.t('done')); }, 2500);
  }
  protected buttonLoad(): void { this.busy.set(true); setTimeout(() => this.busy.set(false), 1800); }
}
