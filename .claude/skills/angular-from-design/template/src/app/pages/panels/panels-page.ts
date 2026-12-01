import { Component, inject } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { config } from '../../theme/config';
import { UiStore } from '../../store/ui.store';
import { Panel, type PanelVariant } from '../../components/panels/panel';
import { Alert } from '../../components/panels/alert';
import { Jumbotron } from '../../components/panels/jumbotron';
import { Button } from '../../components/buttons/button';
import { ProgressBar } from '../../components/dashboard/progress-bar';
import { GRID } from '../../components/grid/grid';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-panels-page', imports: [Panel, Alert, Jumbotron, Button, ProgressBar, GRID, PageShell, Demo], templateUrl: './panels-page.html' })
export class PanelsPage {
  protected readonly t = pageText('panels', { nb, nn, en });
  protected readonly variants: PanelVariant[] = ['default', 'primary', 'secondary', 'accent', 'soft', 'soft-accent', 'edge', 'dashed', 'dark'];
  readonly #surfaces = config.surfaces.map((s, i) => ({ ...s, n: i + 1 }));
  protected readonly siteCards = this.#surfaces.filter((s) => s.kind === 'card');
  protected readonly siteBands = this.#surfaces.filter((s) => s.kind === 'band');
  readonly #ui = inject(UiStore);
  protected plain(v: string): boolean { return ['edge', 'dashed'].includes(v); }
  protected notify(kind: 'info' | 'success' | 'error'): void { this.#ui[kind](this.t(`t.${kind}`)); }
}
