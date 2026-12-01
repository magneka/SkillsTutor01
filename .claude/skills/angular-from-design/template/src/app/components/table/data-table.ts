import { Component, TemplateRef, computed, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Icon } from '../icon/icon';
import { Spinner } from '../spinner/spinner';
import { Pagination } from './pagination';
import { commonText } from '../../i18n/i18n';

export interface Column<T> {
  key: keyof T & string;
  label: string;
  align?: 'left' | 'right';
  /** Text for the cell (default: the raw value). */
  render?: (row: T) => string;
  /** Custom markup for the cell, e.g. a badge: <ng-template #tpl let-row>…</ng-template>. */
  cell?: TemplateRef<{ $implicit: T }>;
  sortable?: boolean;
}

/** Presentational table: search, filters, sortable headers, page-size select and pagination. No data logic inside (see store/table.store.ts). */
@Component({ selector: 'ds-data-table', imports: [Icon, Spinner, Pagination, NgTemplateOutlet], templateUrl: './data-table.html' })
export class DataTable<T extends { id: number | string }> {
  readonly columns = input.required<Column<T>[]>();
  /** Rows of the current page — already filtered and sorted by the store. */
  readonly rows = input.required<T[]>();
  readonly total = input.required<number>();
  readonly page = input.required<number>();
  readonly pageCount = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly pageSizes = input.required<number[]>();
  readonly sort = input<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  readonly search = input('');
  readonly loading = input(false);
  readonly caption = input.required<string>();
  /** Extra filter controls shown in the toolbar (e.g. a department select). */
  readonly filters = input<TemplateRef<unknown>>();
  readonly sortChange = output<keyof T & string>();
  readonly searchChange = output<string>();
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected readonly t = commonText();
  protected readonly from = computed(() => (this.total() ? (this.page() - 1) * this.pageSize() + 1 : 0));
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  protected ariaSort(key: string): string { const s = this.sort(); return s?.key === key ? (s.dir === 'asc' ? 'ascending' : 'descending') : 'none'; }
  protected text(c: Column<T>, r: T): string { return c.render ? c.render(r) : String(r[c.key] ?? ''); }
  protected value(e: Event): string { return (e.target as HTMLInputElement | HTMLSelectElement).value; }
  protected readonly Number = Number;
}
