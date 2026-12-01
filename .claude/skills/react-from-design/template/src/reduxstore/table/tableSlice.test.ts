import { makeStore } from '../store';
import reducer, { selectTablePage, selectVisibleRows, setDepartment, setPage, setPageSize, setSearch, toggleSort } from './tableSlice';
import { generateRows } from './demoData';

const withRows = (names: string[]) => {
  const store = makeStore();
  const rows = names.map((name, i) => ({ id: i + 1, name, city: 'Oslo', department: i % 2 ? 'Design' : 'Salg', salary: 1000.5 * (i + 1), started: '2020-01-0' + ((i % 9) + 1), active: true }));
  store.dispatch({ type: 'table/fetchRows/fulfilled', payload: rows });
  return store;
};

describe('table store', () => {
  it('sorts Æ Ø Å after Z in Norwegian but Å with A in English', () => {
    const store = withRows(['Åse', 'Zara', 'Anders', 'Øystein', 'Ærlend']);
    store.dispatch(toggleSort('name'));
    const nb = selectVisibleRows(store.getState(), 'nb-NO').map((r) => r.name);
    const en = selectVisibleRows(store.getState(), 'en-GB').map((r) => r.name);
    expect(nb).toEqual(['Anders', 'Zara', 'Ærlend', 'Øystein', 'Åse']);
    expect(en.indexOf('Åse')).toBeLessThan(en.indexOf('Zara'));
  });
  it('toggles direction and sorts numbers numerically', () => {
    const store = withRows(['a', 'b', 'c']);
    store.dispatch(toggleSort('salary')); store.dispatch(toggleSort('salary'));
    expect(selectVisibleRows(store.getState(), 'nb-NO').map((r) => r.id)).toEqual([3, 2, 1]);
  });
  it('filters by search (incl. locale-formatted numbers) and department', () => {
    const store = withRows(['Kari', 'Ola', 'Kåre', 'Nils']);
    store.dispatch(setSearch('kå'));
    expect(selectVisibleRows(store.getState(), 'nb-NO').map((r) => r.name)).toEqual(['Kåre']);
    store.dispatch(setSearch('2 001,00'.replace(' ', ' ')));
    expect(selectVisibleRows(store.getState(), 'nb-NO')).toHaveLength(1);
    store.dispatch(setSearch('')); store.dispatch(setDepartment('Design'));
    expect(selectVisibleRows(store.getState(), 'nb-NO').every((r) => r.department === 'Design')).toBe(true);
  });
  it('pages through 10 000 rows quickly', () => {
    const store = makeStore();
    store.dispatch({ type: 'table/fetchRows/fulfilled', payload: generateRows(10000) });
    store.dispatch(setPageSize(50)); store.dispatch(setPage(3));
    const t0 = performance.now();
    store.dispatch(toggleSort('city'));
    const page = selectTablePage(store.getState(), 'nb-NO');
    expect(performance.now() - t0).toBeLessThan(500);
    expect(page).toMatchObject({ total: 10000, page: 1, pageCount: 200 });
    expect(page.rows).toHaveLength(50);
  });
  it('resets to page 1 when the search changes', () => {
    let s = reducer(undefined, setPage(5));
    s = reducer(s, setSearch('x'));
    expect(s.page).toBe(1);
  });
});
