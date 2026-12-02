import { useTableStore } from './table';
import { useLanguageStore } from '../language/language';
import { generateRows } from './demoData';

const withRows = (names: string[]) => {
  const store = useTableStore();
  store.setRows(names.map((name, i) => ({ id: i + 1, name, city: 'Oslo', department: i % 2 ? 'Design' : 'Salg', salary: 1000.5 * (i + 1), started: '2020-01-0' + ((i % 9) + 1), active: true })));
  return store;
};

describe('table store', () => {
  afterEach(() => useLanguageStore().setLanguage('nb'));
  it('sorts Æ Ø Å after Z in Norwegian but Å with A in English', () => {
    const store = withRows(['Åse', 'Zara', 'Anders', 'Øystein', 'Ærlend']);
    store.toggleSort('name');
    expect(store.visibleRows.map((r) => r.name)).toEqual(['Anders', 'Zara', 'Ærlend', 'Øystein', 'Åse']);
    useLanguageStore().setLanguage('en');
    const en = store.visibleRows.map((r) => r.name);
    expect(en.indexOf('Åse')).toBeLessThan(en.indexOf('Zara'));
  });
  it('toggles direction and sorts numbers numerically', () => {
    const store = withRows(['a', 'b', 'c']);
    store.toggleSort('salary'); store.toggleSort('salary');
    expect(store.visibleRows.map((r) => r.id)).toEqual([3, 2, 1]);
  });
  it('filters by search (incl. locale-formatted numbers) and department', () => {
    const store = withRows(['Kari', 'Ola', 'Kåre', 'Nils']);
    store.setSearch('kå');
    expect(store.visibleRows.map((r) => r.name)).toEqual(['Kåre']);
    store.setSearch(new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 2 }).format(2001));
    expect(store.visibleRows).toHaveLength(1);
    store.setSearch(''); store.setDepartment('Design');
    expect(store.visibleRows.every((r) => r.department === 'Design')).toBe(true);
  });
  it('pages through 10 000 rows quickly', () => {
    const store = useTableStore();
    store.setRows(generateRows(10000));
    store.setPageSize(50); store.setPage(3);
    const t0 = performance.now();
    store.toggleSort('city');
    const page = store.tablePage;
    expect(performance.now() - t0).toBeLessThan(500);
    expect(page).toMatchObject({ total: 10000, page: 1, pageCount: 200 });
    expect(page.rows).toHaveLength(50);
  });
  it('resets to page 1 when the search changes', () => {
    const store = useTableStore();
    store.setPage(5); store.setSearch('x');
    expect(store.page).toBe(1);
  });
  it('loads rows through fetchRows and reports failures', async () => {
    vi.useFakeTimers();
    const store = useTableStore();
    const ok = store.fetchRows(25);
    expect(store.status).toBe('loading');
    await vi.runAllTimersAsync(); await ok;
    expect(store.status).toBe('succeeded');
    expect(store.tablePage.total).toBe(25);
    const bad = store.fetchRows(5, true).catch((e: Error) => e.message);
    await vi.runAllTimersAsync();
    expect(await bad).toBe('HTTP 503');
    expect(store.status).toBe('failed');
    vi.useRealTimers();
  });
});
