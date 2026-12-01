import { TableStore, filterSort } from './table.svelte';
import { generateRows, type PersonRow } from './demoData';

const withRows = (names: string[]) => {
  const store = new TableStore();
  store.setRows(names.map((name, i): PersonRow => ({ id: i + 1, name, city: 'Oslo', department: i % 2 ? 'Design' : 'Salg', salary: 1000.5 * (i + 1), started: '2020-01-0' + ((i % 9) + 1), active: true })));
  return store;
};

describe('table store', () => {
  it('sorts Æ Ø Å after Z in Norwegian but Å with A in English', () => {
    const store = withRows(['Åse', 'Zara', 'Anders', 'Øystein', 'Ærlend']);
    store.toggleSort('name');
    expect(store.visible.map((r) => r.name)).toEqual(['Anders', 'Zara', 'Ærlend', 'Øystein', 'Åse']); // default language nb
    const en = filterSort(store.rows, '', '', store.sort, 'en-GB').map((r) => r.name);
    expect(en.indexOf('Åse')).toBeLessThan(en.indexOf('Zara'));
  });
  it('toggles direction and sorts numbers numerically', () => {
    const store = withRows(['a', 'b', 'c']);
    store.toggleSort('salary'); store.toggleSort('salary');
    expect(store.visible.map((r) => r.id)).toEqual([3, 2, 1]);
  });
  it('filters by search (incl. locale-formatted numbers) and department', () => {
    const store = withRows(['Kari', 'Ola', 'Kåre', 'Nils']);
    store.setSearch('kå');
    expect(store.visible.map((r) => r.name)).toEqual(['Kåre']);
    store.setSearch(new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 2 }).format(2001));
    expect(store.visible).toHaveLength(1);
    store.setSearch(''); store.setDepartment('Design');
    expect(store.visible.every((r) => r.department === 'Design')).toBe(true);
  });
  it('pages through 10 000 rows quickly', () => {
    const store = new TableStore();
    store.setRows(generateRows(10000));
    store.setPageSize(50); store.setPage(3);
    const t0 = performance.now();
    store.toggleSort('city');
    const page = store.view;
    expect(performance.now() - t0).toBeLessThan(500);
    expect(page).toMatchObject({ total: 10000, page: 1, pageCount: 200 });
    expect(page.rows).toHaveLength(50);
  });
  it('resets to page 1 when the search changes', () => {
    const store = withRows(['a']);
    store.setPage(5); store.setSearch('x');
    expect(store.page).toBe(1);
  });
});
