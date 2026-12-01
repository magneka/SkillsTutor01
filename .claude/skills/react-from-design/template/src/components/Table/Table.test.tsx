import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '../../i18n/i18n';
import { DataTable } from './DataTable';
import { Pagination, pageList } from './Pagination';
import { SimpleTable } from './SimpleTable';

type R = { id: number; name: string };
const base = {
  columns: [{ key: 'id' as const, label: 'ID' }, { key: 'name' as const, label: 'Name' }],
  rows: [{ id: 1, name: 'Åse' }, { id: 2, name: 'Zara' }] as R[],
  total: 2, page: 1, pageCount: 1, pageSize: 10, pageSizes: [10, 50, 100], sort: null, search: '', caption: 'People',
  onSort: vi.fn(), onSearch: vi.fn(), onPage: vi.fn(), onPageSize: vi.fn(),
};

describe('DataTable', () => {
  it('renders rows and reports sort, search and page size', async () => {
    render(<DataTable {...base} />);
    expect(screen.getByText('Åse')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: /Name/ })[0]);
    expect(base.onSort).toHaveBeenCalledWith('name');
    await userEvent.type(screen.getByRole('searchbox'), 'a');
    expect(base.onSearch).toHaveBeenCalledWith('a');
    await userEvent.selectOptions(screen.getAllByRole('combobox')[0], '50');
    expect(base.onPageSize).toHaveBeenCalledWith(50);
  });
  it('shows a spinner while loading', () => {
    render(<DataTable {...base} loading />);
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
  });
});

describe('Pagination', () => {
  it('collapses long page ranges', () => {
    expect(pageList(6, 1000)).toEqual([1, '…', 4, 5, 6, 7, 8, '…', 1000]);
  });
  it('disables previous on the first page', async () => {
    const onChange = vi.fn();
    render(<Pagination page={1} pageCount={3} onChange={onChange} />);
    expect(screen.getAllByRole('button')[0]).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /3/ }));
    expect(onChange).toHaveBeenCalledWith(3);
  });
});

describe('SimpleTable', () => {
  it('applies the style variant', () => {
    const { container } = render(<SimpleTable variant="table-striped" caption="c" head={['A']} rows={[['x']]} />);
    expect(container.querySelector('table')).toHaveClass('table', 'table-striped');
  });
});
