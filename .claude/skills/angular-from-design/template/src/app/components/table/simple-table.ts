import { Component, input } from '@angular/core';
import type { Cell } from './page-list';

/** Static table in the design system's styles. variant: any of table-striped table-hover table-bordered table-sm table-head-primary table-head-dark */
@Component({ selector: 'ds-simple-table', templateUrl: './simple-table.html' })
export class SimpleTable {
  readonly variant = input('');
  readonly caption = input.required<string>();
  readonly head = input.required<string[]>();
  readonly rows = input.required<Cell[][]>();
  protected obj(c: Cell): Exclude<Cell, string | number> | null { return typeof c === 'object' ? c : null; }
}
