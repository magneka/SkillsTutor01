import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import type { Component } from 'vue';
import DataTableSfc, { type Column } from './DataTable.vue';

// render() can't infer a generic SFC's props
const DataTable = DataTableSfc as Component;

type R = { id: number; name: string };
import Pagination from './Pagination.vue';
import SimpleTable from './SimpleTable.vue';
import { pageList } from './pageList';

const base = () => ({
  columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }] as Column<R>[],
  rows: [{ id: 1, name: 'Åse' }, { id: 2, name: 'Zara' }] as R[],
  total: 2, page: 1, pageCount: 1, pageSize: 10, pageSizes: [10, 50, 100], sort: null, search: '', caption: 'People',
  onSort: vi.fn(), onSearch: vi.fn(), onPage: vi.fn(), onPageSize: vi.fn(),
});

describe('DataTable', () => {
  it('renders rows and reports sort, search and page size', async () => {
    const p = base();
    render(DataTable, { props: p });
    expect(screen.getByText('Åse')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: /Name/ })[0]);
    expect(p.onSort).toHaveBeenCalledWith('name');
    await userEvent.type(screen.getByRole('searchbox'), 'a');
    expect(p.onSearch).toHaveBeenCalledWith('a');
    await userEvent.selectOptions(screen.getAllByRole('combobox')[0], '50');
    expect(p.onPageSize).toHaveBeenCalledWith(50);
  });
  it('shows a spinner while loading', () => {
    render(DataTable, { props: { ...base(), loading: true } });
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
  });
  it('renders custom cells from a slot', () => {
    render(DataTable, { props: base(), slots: { 'cell-name': '<template #cell-name="{ row }"><em>{{ row.name }}!</em></template>' } });
    expect(screen.getByText('Zara!').tagName).toBe('EM');
  });
});

describe('Pagination', () => {
  it('collapses long page ranges', () => {
    expect(pageList(6, 1000)).toEqual([1, '…', 4, 5, 6, 7, 8, '…', 1000]);
  });
  it('disables previous on the first page', async () => {
    const onChange = vi.fn();
    render(Pagination, { props: { page: 1, pageCount: 3, onChange } });
    expect(screen.getAllByRole('button')[0]).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /3/ }));
    expect(onChange).toHaveBeenCalledWith(3);
  });
});

describe('SimpleTable', () => {
  it('applies the style variant', () => {
    const { container } = render(SimpleTable, { props: { variant: 'table-striped', caption: 'c', head: ['A'], rows: [['x']] } });
    expect(container.querySelector('table')).toHaveClass('table', 'table-striped');
  });
});
