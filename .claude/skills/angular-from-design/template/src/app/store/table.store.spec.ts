import { TestBed } from '@angular/core/testing';
import { TableStore, filterSort } from './table.store';
import { LanguageStore } from './language.store';
import { generateRows, type PersonRow } from './demo-data';

const row = (id: number, name: string, extra: Partial<PersonRow> = {}): PersonRow =>
  ({ id, name, city: 'Oslo', department: 'Salg', salary: 1000 + id, started: '2020-01-01', active: true, ...extra });

describe('table store', () => {
  it('sorts Æ Ø Å after Z in Norwegian but Å with A in English', () => {
    const rows = [row(1, 'Åse'), row(2, 'Zara'), row(3, 'Anne'), row(4, 'Øystein'), row(5, 'Ærlig')];
    const sort = { key: 'name' as const, dir: 'asc' as const };
    expect(filterSort(rows, '', '', sort, 'nb-NO').map((r) => r.name)).toEqual(['Anne', 'Zara', 'Ærlig', 'Øystein', 'Åse']);
    const en = filterSort(rows, '', '', sort, 'en-GB').map((r) => r.name);
    expect(en.indexOf('Åse')).toBeLessThan(en.indexOf('Zara'));
    expect(en.indexOf('Øystein')).toBeLessThan(en.indexOf('Zara'));
  });
  it('toggles direction and sorts numbers numerically', () => {
    const store = TestBed.inject(TableStore);
    store.setRows([row(10, 'a', { salary: 9 }), row(2, 'b', { salary: 100 }), row(33, 'c', { salary: 20 })]);
    store.toggleSort('salary');
    expect(store.view().rows.map((r) => r.salary)).toEqual([9, 20, 100]);
    store.toggleSort('salary');
    expect(store.view().rows.map((r) => r.salary)).toEqual([100, 20, 9]);
  });
  it('filters by search (incl. locale-formatted numbers) and department', () => {
    const store = TestBed.inject(TableStore);
    store.setRows([row(1, 'Kari', { salary: 1234.5 }), row(2, 'Ola', { department: 'Design' })]);
    store.setSearch('234,50'); // nb-NO formats 1234.5 as 1 234,50 (with a no-break space)
    expect(store.view().rows.map((r) => r.name)).toEqual(['Kari']);
    store.setSearch('');
    store.setDepartment('Design');
    expect(store.view().rows.map((r) => r.name)).toEqual(['Ola']);
    TestBed.inject(LanguageStore).set('en');
    store.setDepartment(''); store.setSearch('1,234.50');
    expect(store.view().total).toBe(1);
  });
  it('pages through 10 000 rows quickly', () => {
    const store = TestBed.inject(TableStore);
    store.setRows(generateRows(10000));
    const t0 = performance.now();
    store.toggleSort('name');
    store.setPageSize(50); store.setPage(7);
    const v = store.view();
    expect(performance.now() - t0).toBeLessThan(500);
    expect(v.total).toBe(10000);
    expect(v.pageCount).toBe(200);
    expect(v.rows.length).toBe(50);
  });
  it('resets to page 1 when the search changes', async () => {
    vi.useFakeTimers();
    const store = TestBed.inject(TableStore);
    const p = store.fetchRows({ count: 300 });
    expect(store.status()).toBe('loading');
    await vi.advanceTimersByTimeAsync(800);
    expect(await p).toEqual({ ok: true, count: 300 });
    store.setPage(3);
    store.setSearch('a');
    expect(store.page()).toBe(1);
    const f = store.fetchRows({ count: 1, fail: true });
    await vi.advanceTimersByTimeAsync(800);
    expect(await f).toEqual({ ok: false, error: 'HTTP 503' });
    vi.useRealTimers();
  });
});
