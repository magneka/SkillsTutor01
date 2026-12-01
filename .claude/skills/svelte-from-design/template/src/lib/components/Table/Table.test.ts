import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import DataTable from './DataTable.svelte';
import Pagination from './Pagination.svelte';
import SimpleTable from './SimpleTable.svelte';
import { pageList } from './pageList';

type R = { id: number; name: string };
const base = () => ({
  columns: [{ key: 'id' as const, label: 'ID' }, { key: 'name' as const, label: 'Name' }],
  rows: [{ id: 1, name: 'Åse' }, { id: 2, name: 'Zara' }] as R[],
  total: 2, page: 1, pageCount: 1, pageSize: 10, pageSizes: [10, 50, 100], sort: null, search: '', caption: 'People',
  onSort: vi.fn(), onSearch: vi.fn(), onPage: vi.fn(), onPageSize: vi.fn(),
});

describe('DataTable', () => {
  it('renders rows and reports sort, search and page size', async () => {
    const p = base();
    render(DataTable<R>, p);
    expect(screen.getByText('Åse')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: /Name/ })[0]);
    expect(p.onSort).toHaveBeenCalledWith('name');
    await userEvent.type(screen.getByRole('searchbox'), 'a');
    expect(p.onSearch).toHaveBeenCalledWith('a');
    await userEvent.selectOptions(screen.getAllByRole('combobox')[0], '50');
    expect(p.onPageSize).toHaveBeenCalledWith(50);
  });
  it('shows a spinner while loading', () => {
    render(DataTable<R>, { ...base(), loading: true });
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
  });
});

describe('Pagination', () => {
  it('collapses long page ranges', () => {
    expect(pageList(6, 1000)).toEqual([1, '…', 4, 5, 6, 7, 8, '…', 1000]);
  });
  it('disables previous on the first page', async () => {
    const onChange = vi.fn();
    render(Pagination, { page: 1, pageCount: 3, onChange });
    expect(screen.getAllByRole('button')[0]).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /3/ }));
    expect(onChange).toHaveBeenCalledWith(3);
  });
});

describe('SimpleTable', () => {
  it('applies the style variant and renders badge cells', () => {
    const { container } = render(SimpleTable, { variant: 'table-striped', caption: 'c', head: ['A', 'B'], rows: [['x', { text: 'On', badge: 'badge-success' }]] });
    expect(container.querySelector('table')).toHaveClass('table', 'table-striped');
    expect(screen.getByText('On')).toHaveClass('badge', 'badge-success');
  });
});
