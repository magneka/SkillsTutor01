import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import i18n from '../../i18n/i18n';
import { Board } from './Board';
import { applyMove, type BoardCard, type GroupBy } from './boardModel';

beforeAll(() => i18n.changeLanguage('en'));
afterAll(() => i18n.changeLanguage('nb'));

const COLUMNS = [{ key: 'todo', label: 'To do' }, { key: 'doing', label: 'Doing', limit: 1 }, { key: 'done', label: 'Done' }];
const CARDS: BoardCard[] = [
  { id: 'K-1', title: 'First', status: 'todo', type: 'story', assignee: 'Ada', priority: 'high' },
  { id: 'K-2', title: 'Second', status: 'doing', type: 'bug', assignee: 'Ada' },
  { id: 'K-3', title: 'Third', status: 'doing', type: 'task', assignee: 'Alan', epic: 'search' },
];

function Wrap({ onCards = (_: BoardCard[]) => {} }) {
  const [cards, setCards] = useState(CARDS);
  const [groupBy, setGroupBy] = useState<GroupBy>('assignee');
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [filter, setFilter] = useState('');
  const set = (c: BoardCard[]) => { setCards(c); onCards(c); };
  return <Board columns={COLUMNS} cards={cards} groupBy={groupBy} collapsed={collapsed} filter={filter}
    onMove={(m) => { const n = cards.map((c) => ({ ...c })); applyMove(n, { ...m, groupBy }); set(n); }} onRestore={set}
    onGroupBy={setGroupBy} onToggleLane={(v) => setCollapsed((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v]))} onCollapse={setCollapsed} onFilter={setFilter} />;
}
const card = (id: string) => document.querySelector<HTMLElement>(`.board-card[data-id="${id}"]`)!;
const cellOf = (id: string) => card(id).closest('ul')!.getAttribute('aria-label');

describe('Board', () => {
  it('renders a lane per assignee and flags a column over its limit', () => {
    render(<Wrap />);
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['Ada', 'Alan']);
    expect(screen.getByText('Doing').closest('.board-col-head')).toHaveClass('is-over-limit');
    expect(cellOf('K-1')).toBe('Ada, To do');
  });

  it('moves a card with the keyboard and announces where it is', async () => {
    const onCards = vi.fn();
    render(<Wrap onCards={onCards} />);
    act(() => card('K-1').focus());
    await userEvent.keyboard('{ }{ArrowRight}');
    expect(cellOf('K-1')).toBe('Ada, Doing');
    expect(card('K-1')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(cellOf('K-1')).toBe('Ada, Doing');
    await userEvent.keyboard('{ArrowDown}{ }');
    expect(cellOf('K-1')).toBe('Alan, Doing');
    expect(onCards.mock.lastCall![0].find((c: BoardCard) => c.id === 'K-1')).toMatchObject({ status: 'doing', assignee: 'Alan' });
    expect(document.querySelector('[aria-live]')).toHaveTextContent('K-1 dropped. Doing, Alan, position 1 of 2');
  });

  it('cancels a keyboard move with Escape', async () => {
    render(<Wrap />);
    act(() => card('K-1').focus());
    await userEvent.keyboard('{ }{ArrowRight}{ArrowRight}{Escape}');
    expect(cellOf('K-1')).toBe('Ada, To do');
  });

  it('collapses a lane, regroups and filters', async () => {
    render(<Wrap />);
    await userEvent.click(screen.getByRole('button', { name: /Ada/ }));
    expect(screen.getByRole('button', { name: /Ada/ })).toHaveAttribute('aria-expanded', 'false');
    await userEvent.selectOptions(screen.getByRole('combobox'), 'epic');
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['search', 'No epic']);
    await userEvent.type(screen.getByRole('searchbox'), 'third');
    expect(document.querySelectorAll('.board-card')).toHaveLength(1);
    expect(document.querySelector('.board-toolbar .badge')).toHaveTextContent('1 issue');
  });

  it('opens a card and moves it from the dialog', async () => {
    render(<Wrap />);
    await userEvent.click(screen.getByText('First'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('High')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    expect(cellOf('K-1')).toBe('Ada, Done');
  });
});
