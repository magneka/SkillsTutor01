import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { defineComponent, h, ref, type PropType } from 'vue';
import i18n from '../../i18n/i18n';
import DualList, { type DualListOption } from './DualList.vue';

beforeAll(() => i18n.changeLanguage('en'));
afterAll(() => i18n.changeLanguage('nb'));

const OPTS: DualListOption[] = ['Ada', 'Alan', 'Grace', 'Linus'].map((x) => ({ value: x, label: x }));

const Wrap = defineComponent({
  props: { initial: { type: Array as PropType<string[]>, default: () => [] }, options: { type: Array as PropType<DualListOption[]>, default: () => OPTS }, ordered: Boolean, onValue: { type: Function as PropType<(v: string[]) => void>, default: () => {} } },
  setup(p) {
    const v = ref<string[]>([...p.initial]);
    return () => h(DualList, { label: 'Team', labels: ['People', 'Chosen'], ordered: p.ordered, options: p.options, modelValue: v.value, 'onUpdate:modelValue': (x: string[]) => { v.value = x; p.onValue(x); } });
  },
});
const lists = () => screen.getAllByRole('listbox');
const texts = (el: HTMLElement) => within(el).queryAllByRole('option').map((o) => o.textContent);

describe('DualList', () => {
  it('moves the selected items to the chosen list and back', async () => {
    const onValue = vi.fn();
    render(Wrap, { props: { onValue } });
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
    render(Wrap);
    expect(screen.getByRole('button', { name: 'Add selected' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add all' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Remove all' })).toBeDisabled();
  });

  it('filters a list and moves only the visible items with Add all', async () => {
    const onValue = vi.fn();
    render(Wrap, { props: { onValue } });
    await userEvent.type(screen.getByRole('searchbox', { name: 'Filter People' }), 'al');
    expect(texts(lists()[0])).toEqual(['Alan']);
    await userEvent.click(screen.getByRole('button', { name: 'Add all' }));
    expect(onValue).toHaveBeenLastCalledWith(['Alan']);
  });

  it('supports the keyboard: arrows, Space, Shift+arrow, Enter, Ctrl+A and Delete', async () => {
    const onValue = vi.fn();
    render(Wrap, { props: { onValue } });
    lists()[0].focus();
    await userEvent.keyboard('{ArrowDown}{ }{Shift>}{ArrowDown}{/Shift}{Enter}');
    expect(onValue).toHaveBeenLastCalledWith(['Alan', 'Grace']);
    lists()[1].focus();
    await userEvent.keyboard('{Control>}a{/Control}{Delete}');
    expect(onValue).toHaveBeenLastCalledWith([]);
  });

  it('moves an item with a double-click', async () => {
    const onValue = vi.fn();
    render(Wrap, { props: { onValue } });
    await userEvent.dblClick(screen.getByRole('option', { name: 'Linus' }));
    expect(onValue).toHaveBeenLastCalledWith(['Linus']);
  });

  it('keeps locked items chosen and disabled items unpicked', async () => {
    const onValue = vi.fn();
    const options = [{ value: 'id', label: 'ID', locked: true }, { value: 'name', label: 'Name' }, { value: 'pay', label: 'Pay', disabled: true }];
    render(Wrap, { props: { initial: ['id', 'name'], options, onValue } });
    await userEvent.click(screen.getByRole('button', { name: 'Remove all' }));
    expect(onValue).toHaveBeenLastCalledWith(['id']);
    expect(screen.getByRole('option', { name: 'Pay' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Add all' })).toBeEnabled(); // Name can go back
  });

  it('reorders chosen items when ordered', async () => {
    const onValue = vi.fn();
    render(Wrap, { props: { initial: ['Ada', 'Alan', 'Grace'], ordered: true, onValue } });
    await userEvent.click(within(lists()[1]).getByRole('option', { name: 'Grace' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move up' }));
    expect(onValue).toHaveBeenLastCalledWith(['Ada', 'Grace', 'Alan']);
  });

  it('shows the error state and greys out when disabled', async () => {
    const { rerender } = render(DualList, { props: { label: 'Team', required: true, error: 'Pick one', options: OPTS, modelValue: [] } });
    expect(screen.getByText('Pick one').closest('.field')).toHaveClass('is-invalid');
    expect(screen.getByText('*')).toHaveClass('req');
    await rerender({ label: 'Team', disabled: true, options: OPTS, modelValue: ['Ada'] });
    expect(screen.getByText('Team').closest('.field')).toHaveClass('is-disabled');
    screen.getAllByRole('button').forEach((b) => expect(b).toBeDisabled());
  });
});
