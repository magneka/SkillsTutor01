import { Component, signal } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { Button, type Variant } from '../../components/buttons/button';
import { ButtonGroup } from '../../components/buttons/button-group';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-buttons-page', imports: [Button, ButtonGroup, PageShell, Demo], templateUrl: './buttons-page.html' })
export class ButtonsPage {
  protected readonly t = pageText('buttons', { nb, nn, en });
  protected readonly variants: Variant[] = ['primary', 'secondary', 'accent', 'success', 'warning', 'danger', 'info'];
  protected readonly views = ['day', 'week', 'month'] as const;
  protected readonly loading = signal(false);
  protected readonly view = signal<string>('week');
  protected fakeSave(): void { this.loading.set(true); setTimeout(() => this.loading.set(false), 1800); }
}
