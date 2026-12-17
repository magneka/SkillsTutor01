import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { language } from '../../stores/language.svelte';
import BoardHarness from '../../../test/BoardHarness.svelte';
import type { BoardCard } from './boardModel';

beforeAll(() => language.set('en'));
afterAll(() => language.set('nb'));

const CARDS: BoardCard[] = [
  { id: 'K-1', title: 'First', status: 'todo', type: 'story', assignee: 'Ada', priority: 'high' },
  { id: 'K-2', title: 'Second', status: 'doing', type: 'bug', assignee: 'Ada' },
  { id: 'K-3', title: 'Third', status: 'doing', type: 'task', assignee: 'Alan', epic: 'search' },
];
const setup = (onCards = vi.fn()) => { render(BoardHarness, { initial: CARDS, onCards }); return onCards; };
const card = (id: string) => document.querySelector<HTMLElement>(`.board-card[data-id="${id}"]`)!;
const cellOf = (id: string) => card(id).closest('ul')!.getAttribute('aria-label');

describe('Board', () => {
  it('renders a lane per assignee and flags a column over its limit', () => {
    setup();
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['Ada', 'Alan']);
    expect(screen.getByText('Doing').closest('.board-col-head')).toHaveClass('is-over-limit');
    expect(cellOf('K-1')).toBe('Ada, To do');
  });

  it('moves a card with the keyboard and announces where it is', async () => {
    const onCards = setup();
    card('K-1').focus();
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
    setup();
    card('K-1').focus();
    await userEvent.keyboard('{ }{ArrowRight}{ArrowRight}{Escape}');
    expect(cellOf('K-1')).toBe('Ada, To do');
  });

  it('collapses a lane, regroups and filters', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /Ada/ }));
    expect(screen.getByRole('button', { name: /Ada/ })).toHaveAttribute('aria-expanded', 'false');
    await userEvent.selectOptions(screen.getByRole('combobox'), 'epic');
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['search', 'No epic']);
    await userEvent.type(screen.getByRole('searchbox'), 'third');
    expect(document.querySelectorAll('.board-card')).toHaveLength(1);
    expect(document.querySelector('.board-toolbar .badge')).toHaveTextContent('1 issue');
  });

  it('opens a card and moves it from the dialog', async () => {
    setup();
    await userEvent.click(screen.getByText('First'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('High')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    expect(cellOf('K-1')).toBe('Ada, Done');
  });
});
