import { Component, signal } from '@angular/core';
import { DataTable, type Column } from './data-table';
import { SimpleTable } from './simple-table';
import { pageList } from './page-list';
import { setup } from '../../testing/setup';

interface Row { id: number; name: string; amount: number }
const ROWS: Row[] = [{ id: 1, name: 'Åse', amount: 10 }, { id: 2, name: 'Bo', amount: 5 }];

@Component({
  imports: [DataTable, SimpleTable],
  template: `
    <ds-data-table [columns]="columns" [rows]="rows" [total]="1000" [page]="1" [pageCount]="100" [pageSize]="10" [pageSizes]="[10, 50, 100]" caption="People"
      [sort]="{ key: 'name', dir: 'asc' }" [loading]="loading()" (sortChange)="events.push('sort:' + $event)" (searchChange)="events.push('search:' + $event)"
      (pageChange)="events.push('page:' + $event)" (pageSizeChange)="events.push('size:' + $event)" />
    <ds-simple-table variant="table-striped" caption="S" [head]="['A', 'B']" [rows]="[['x', { text: 'ok', badge: 'badge-success' }], [1, { text: 'c', code: true }]]" />`,
})
class Host {
  loading = signal(false);
  events: string[] = [];
  rows = ROWS;
  columns: Column<Row>[] = [{ key: 'id', label: 'Id', align: 'right' }, { key: 'name', label: 'Name' }, { key: 'amount', label: 'Amount', render: (r) => `${r.amount} kr` }];
}

describe('DataTable', () => {
  it('renders rows and reports sort, search and page size', async () => {
    const { $, $$, cmp, click, type, stable } = await setup(Host);
    expect($$('ds-data-table tbody tr').length).toBe(2);
    expect($$('ds-data-table tbody tr')[0].textContent).toContain('10 kr');
    expect($$('th')[1].getAttribute('aria-sort')).toBe('ascending');
    await click($$('.sort-btn')[2]);
    await type($('.table-toolbar input'), 'bo');
    const size = $<HTMLSelectElement>('.table-footer select');
    size.value = '50'; size.dispatchEvent(new Event('change')); await stable();
    await click($$('.pagination button')[2]);
    expect(cmp.events).toEqual(['sort:amount', 'search:bo', 'size:50', 'page:2']);
    expect($('.table-footer span').textContent).toMatch(/1.10.*1000/);
  });
  it('shows a spinner while loading', async () => {
    const { $, cmp, stable } = await setup(Host);
    cmp.loading.set(true); await stable();
    expect($('ds-data-table tbody .spinner')).not.toBeNull();
    expect($('.table-wrap').getAttribute('aria-busy')).toBe('true');
  });
  it('collapses long page ranges', () => {
    expect(pageList(6, 1000)).toEqual([1, '…', 4, 5, 6, 7, 8, '…', 1000]);
    expect(pageList(1, 3)).toEqual([1, 2, 3]);
  });
  it('disables previous on the first page', async () => {
    const { $$ } = await setup(Host);
    const buttons = $$<HTMLButtonElement>('.pagination button');
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].getAttribute('aria-current')).toBe('page');
  });
  it('applies the style variant and renders badge cells', async () => {
    const { $ } = await setup(Host);
    expect($('ds-simple-table table').classList).toContain('table-striped');
    expect($('ds-simple-table .badge.badge-success')?.textContent).toBe('ok');
    expect($('ds-simple-table code')?.textContent).toBe('c');
  });
});
