import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { language } from '../../stores/language.svelte';
import DualList, { type DualListOption } from './DualList.svelte';

beforeAll(() => language.set('en'));
afterAll(() => language.set('nb'));

const OPTS: DualListOption[] = ['Ada', 'Alan', 'Grace', 'Linus'].map((x) => ({ value: x, label: x }));
const setup = (props: Partial<{ value: string[]; options: DualListOption[]; ordered: boolean }> = {}) => {
  const onChange = vi.fn();
  render(DualList, { label: 'Team', labels: ['People', 'Chosen'], options: OPTS, value: [], onChange, ...props });
  return onChange;
};
const lists = () => screen.getAllByRole('listbox');
const texts = (el: HTMLElement) => within(el).queryAllByRole('option').map((o) => o.textContent);

describe('DualList', () => {
  it('moves the selected items to the chosen list and back', async () => {
    const onChange = setup();
    await userEvent.click(screen.getByRole('option', { name: 'Alan' }));
    await userEvent.click(screen.getByRole('option', { name: 'Grace' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add selected' }));
    expect(onChange).toHaveBeenLastCalledWith(['Alan', 'Grace']);
    expect(texts(lists()[1])).toEqual(['Alan', 'Grace']);
    // moved items stay selected, so Remove undoes the move
    await userEvent.click(screen.getByRole('button', { name: 'Remove selected' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('disables the buttons that have nothing to do', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Add selected' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add all' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Remove all' })).toBeDisabled();
  });

  it('filters a list and moves only the visible items with Add all', async () => {
    const onChange = setup();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Filter People' }), 'al');
    expect(texts(lists()[0])).toEqual(['Alan']);
    await userEvent.click(screen.getByRole('button', { name: 'Add all' }));
    expect(onChange).toHaveBeenLastCalledWith(['Alan']);
  });

  it('supports the keyboard: arrows, Space, Shift+arrow, Enter, Ctrl+A and Delete', async () => {
    const onChange = setup();
    lists()[0].focus();
    await userEvent.keyboard('{ArrowDown}{ }{Shift>}{ArrowDown}{/Shift}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['Alan', 'Grace']);
    lists()[1].focus();
    await userEvent.keyboard('{Control>}a{/Control}{Delete}');
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('moves an item with a double-click', async () => {
    const onChange = setup();
    await userEvent.dblClick(screen.getByRole('option', { name: 'Linus' }));
    expect(onChange).toHaveBeenLastCalledWith(['Linus']);
  });

  it('keeps locked items chosen and disabled items unpicked', async () => {
    const options = [{ value: 'id', label: 'ID', locked: true }, { value: 'name', label: 'Name' }, { value: 'pay', label: 'Pay', disabled: true }];
    const onChange = setup({ value: ['id', 'name'], options });
    await userEvent.click(screen.getByRole('button', { name: 'Remove all' }));
    expect(onChange).toHaveBeenLastCalledWith(['id']);
    expect(screen.getByRole('option', { name: 'Pay' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Add all' })).toBeEnabled(); // Name can go back
  });

  it('reorders chosen items when ordered', async () => {
    const onChange = setup({ value: ['Ada', 'Alan', 'Grace'], ordered: true });
    await userEvent.click(within(lists()[1]).getByRole('option', { name: 'Grace' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move up' }));
    expect(onChange).toHaveBeenLastCalledWith(['Ada', 'Grace', 'Alan']);
  });

  it('shows the error state and greys out when disabled', async () => {
    const { rerender } = render(DualList, { label: 'Team', required: true, error: 'Pick one', options: OPTS, value: [] });
    expect(screen.getByText('Pick one').closest('.field')).toHaveClass('is-invalid');
    expect(screen.getByText('*')).toHaveClass('req');
    await rerender({ label: 'Team', required: false, error: undefined, disabled: true, options: OPTS, value: ['Ada'] });
    expect(screen.getByText('Team').closest('.field')).toHaveClass('is-disabled');
    screen.getAllByRole('button').forEach((b) => expect(b).toBeDisabled());
  });
});
