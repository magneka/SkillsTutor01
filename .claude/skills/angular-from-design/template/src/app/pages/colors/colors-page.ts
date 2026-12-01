import { Component } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { config } from '../../theme/config';
import { Swatch } from '../../components/colors/swatch';
import { ScaleStrip } from '../../components/colors/scale-strip';
import { SurfaceSwatch } from '../../components/colors/surface-swatch';
import { SimpleTable } from '../../components/table/simple-table';
import type { Cell } from '../../components/table/page-list';
import { GRID } from '../../components/grid/grid';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-colors-page', imports: [Swatch, ScaleStrip, SurfaceSwatch, SimpleTable, GRID, PageShell, Demo], templateUrl: './colors-page.html' })
export class ColorsPage {
  protected readonly t = pageText('colors', { nb, nn, en });
  protected readonly brand = ['primary', 'secondary', 'accent', 'extra1', 'extra2'];
  protected readonly scales = ['primary', 'secondary', 'accent'];
  protected readonly neutrals = ['bg', 'surface', 'surface-2', 'text', 'muted', 'border'];
  protected readonly semantic = ['success', 'warning', 'danger', 'info'];
  protected readonly surfaces = config.surfaces;
  protected readonly sources = Object.entries(config.sources);
  protected readonly source = config.brand.source;
  protected readonly space = [4, 8, 12, 16, 24, 32, 48, 64];
  protected readonly radii = ['0', 'var(--radius-sm)', 'var(--radius)', 'var(--radius-lg)', 'var(--radius-pill)'];
  readonly #colors = config.colors as Record<string, string>;
  protected sourceRows(): Cell[][] { return this.sources.map(([k, how]) => [{ text: `--${k}`, code: true }, this.#colors[k] ?? '', how]); }
  protected radiusName(r: string): string { return r.replace(/var\(|\)/g, ''); }
}
