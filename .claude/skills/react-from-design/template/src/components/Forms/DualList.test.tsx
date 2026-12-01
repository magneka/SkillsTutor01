import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import i18n from '../../i18n/i18n';

beforeAll(() => i18n.changeLanguage('en'));
afterAll(() => i18n.changeLanguage('nb'));
import { DualList, type DualListOption } from './DualList';

const OPTS: DualListOption[] = ['Ada', 'Alan', 'Grace', 'Linus'].map((x) => ({ value: x, label: x }));

function Wrap({ initial = [] as string[], options = OPTS, ordered = false, onValue = (_: string[]) => {} }) {
  const [v, setV] = useState(initial);
  return <DualList label="Team" labels={['People', 'Chosen']} ordered={ordered} options={options} value={v} onChange={(x) => { setV(x); onValue(x); }} />;
}
const lists = () => screen.getAllByRole('listbox');
const texts = (el: HTMLElement) => within(el).queryAllByRole('option').map((o) => o.textContent);

describe('DualList', () => {
  it('moves the selected items to the chosen list and back', async () => {
    const onValue = vi.fn();
    render(<Wrap onValue={onValue} />);
    await userEvent.click(screen.getByRole('option', { name: 'Alan' }));
    await userEvent.click(screen.getByRole('option', { name: 'Grace' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add selected' }));
    expect(onValue).toHaveBeenLastCalledWith(['Alan', 'Grace']);
    expect(texts(lists()[1])).toEqual(['Alan', 'Grace']);
    // moved items stay selected, so Remove undoes the move
    await userEvent.click(screen.getByRole('button', { name: 'Remove selected' }));
    expect(onValue).toHaveBeenLastCalledWith([]);
  });

  it('disables the buttons that have nothing to do', () => {
    render(<Wrap />);
    expect(screen.getByRole('button', { name: 'Add selected' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add all' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Remove all' })).toBeDisabled();
  });

  it('filters a list and moves only the visible items with Add all', async () => {
    const onValue = vi.fn();
    render(<Wrap onValue={onValue} />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Filter People' }), 'al');
    expect(texts(lists()[0])).toEqual(['Alan']);
    await userEvent.click(screen.getByRole('button', { name: 'Add all' }));
    expect(onValue).toHaveBeenLastCalledWith(['Alan']);
  });

  it('supports the keyboard: arrows, Space, Shift+arrow, Enter, Ctrl+A and Delete', async () => {
    const onValue = vi.fn();
    render(<Wrap onValue={onValue} />);
    act(() => lists()[0].focus());
    await userEvent.keyboard('{ArrowDown}{ }{Shift>}{ArrowDown}{/Shift}{Enter}');
    expect(onValue).toHaveBeenLastCalledWith(['Alan', 'Grace']);
    act(() => lists()[1].focus());
    await userEvent.keyboard('{Control>}a{/Control}{Delete}');
    expect(onValue).toHaveBeenLastCalledWith([]);
  });

  it('moves an item with a double-click', async () => {
    const onValue = vi.fn();
    render(<Wrap onValue={onValue} />);
    await userEvent.dblClick(screen.getByRole('option', { name: 'Linus' }));
    expect(onValue).toHaveBeenLastCalledWith(['Linus']);
  });

  it('keeps locked items chosen and disabled items unpicked', async () => {
    const onValue = vi.fn();
    const options = [{ value: 'id', label: 'ID', locked: true }, { value: 'name', label: 'Name' }, { value: 'pay', label: 'Pay', disabled: true }];
    render(<Wrap initial={['id', 'name']} options={options} onValue={onValue} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove all' }));
    expect(onValue).toHaveBeenLastCalledWith(['id']);
    expect(screen.getByRole('option', { name: 'Pay' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Add all' })).toBeEnabled(); // Name can go back
  });

  it('reorders chosen items when ordered', async () => {
    const onValue = vi.fn();
    render(<Wrap initial={['Ada', 'Alan', 'Grace']} ordered onValue={onValue} />);
    await userEvent.click(within(lists()[1]).getByRole('option', { name: 'Grace' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move up' }));
    expect(onValue).toHaveBeenLastCalledWith(['Ada', 'Grace', 'Alan']);
  });

  it('shows the error state and greys out when disabled', () => {
    const { rerender } = render(<DualList label="Team" required error="Pick one" options={OPTS} value={[]} onChange={() => {}} />);
    expect(screen.getByText('Pick one').closest('.field')).toHaveClass('is-invalid');
    expect(screen.getByText('*')).toHaveClass('req');
    rerender(<DualList label="Team" disabled options={OPTS} value={['Ada']} onChange={() => {}} />);
    expect(screen.getByText('Team').closest('.field')).toHaveClass('is-disabled');
    screen.getAllByRole('button').forEach((b) => expect(b).toBeDisabled());
  });
});
