import { Component } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { GRID } from '../../components/grid/grid';
import { SimpleTable } from '../../components/table/simple-table';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-grid-page', imports: [GRID, SimpleTable, PageShell, Demo], templateUrl: './grid-page.html' })
export class GridPage {
  protected readonly t = pageText('grid', { nb, nn, en });
  protected readonly tiers = [['xs', '<576px', '.col-* / .col-xs-*', '100%'], ['sm', '576px', '.col-sm-*', '540px'], ['md', '768px', '.col-md-*', '720px'],
    ['lg', '992px', '.col-lg-*', '960px'], ['xl', '1200px', '.col-xl-*', '1140px'], ['xxl', '1400px', '.col-xxl-*', '1320px']];
  protected readonly twelve = Array.from({ length: 12 }, (_, i) => i);
}
