import { Component, computed, inject } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { LanguageStore } from '../../store/language.store';
import { TableStore, type SortKey } from '../../store/table.store';
import { UiStore } from '../../store/ui.store';
import { DEPARTMENTS, type PersonRow } from '../../store/demo-data';
import { config } from '../../theme/config';
import { DataTable, type Column } from '../../components/table/data-table';
import { SimpleTable } from '../../components/table/simple-table';
import type { Cell } from '../../components/table/page-list';
import { Button } from '../../components/buttons/button';
import { GRID } from '../../components/grid/grid';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-table-page', imports: [DataTable, SimpleTable, Button, GRID, PageShell, Demo], templateUrl: './table-page.html' })
export class TablePage {
  protected readonly t = pageText('table', { nb, nn, en });
  protected readonly table = inject(TableStore);
  readonly #ui = inject(UiStore);
  readonly #language = inject(LanguageStore);
  protected readonly departments = DEPARTMENTS;
  protected readonly pageSizes = config.table.pageSizes;

  protected readonly fmt = computed(() => {
    const loc = this.#language.locale();
    return {
      money: new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      date: new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'short', day: 'numeric' }),
      int: new Intl.NumberFormat(loc),
    };
  });
  /** Columns follow the language (labels and number/date formats). `cell` templates are passed in from the HTML. */
  protected columns(active: Column<PersonRow>['cell']): Column<PersonRow>[] {
    const f = this.fmt();
    return [
      { key: 'id', label: this.t('c.id'), align: 'right', render: (r) => f.int.format(r.id) },
      { key: 'name', label: this.t('c.name') },
      { key: 'city', label: this.t('c.city') },
      { key: 'department', label: this.t('c.department') },
      { key: 'salary', label: this.t('c.salary'), align: 'right', render: (r) => f.money.format(r.salary) },
      { key: 'started', label: this.t('c.started'), render: (r) => f.date.format(new Date(r.started)) },
      { key: 'active', label: this.t('c.active'), cell: active },
    ];
  }
  protected readonly head = computed(() => [this.t('c.name'), this.t('c.city'), this.t('c.active'), this.t('c.salary')]);
  protected readonly sample = computed<Cell[][]>(() => this.table.view().rows.slice(0, 4).map((r) =>
    [r.name, r.city, { text: r.active ? this.t('active') : this.t('inactive'), badge: r.active ? 'badge-success' : 'badge-neutral' }, this.fmt().money.format(r.salary)]));

  constructor() { if (this.table.status() === 'idle') void this.load(); }

  async load(fail = false): Promise<void> {
    const r = await this.table.fetchRows({ count: config.table.demoRows, fail });
    if (r.ok) this.#ui.success(this.t('common:table.loaded', { count: r.count }));
    else this.#ui.error(this.t('common:table.failed', { error: r.error }));
  }
  protected sortBy(k: string): void { this.table.toggleSort(k as SortKey); }
  protected value(e: Event): string { return (e.target as HTMLSelectElement).value; }
}
