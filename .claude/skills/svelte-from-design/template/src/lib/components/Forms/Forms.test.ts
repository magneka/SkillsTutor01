import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import TextField from './TextField.svelte';
import TextAreaField from './TextAreaField.svelte';
import SelectField from './SelectField.svelte';
import ChoiceGroup from './ChoiceGroup.svelte';
import FormAlert from './FormAlert.svelte';

describe('form fields', () => {
  it('shows help text, or the error instead of it, and marks required fields', async () => {
    const { rerender } = render(TextField, { label: 'Name', required: true, help: 'Your name', value: '' });
    expect(screen.getByText('Your name')).toHaveClass('field-help');
    expect(screen.getByText('*')).toHaveClass('req');
    await rerender({ label: 'Name', required: true, help: 'Your name', error: 'Required', value: '' });
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Required').closest('.field')).toHaveClass('is-invalid');
  });
  it('reports typed values', async () => {
    const onChange = vi.fn();
    render(TextAreaField, { label: 'Msg', onChange });
    await userEvent.type(screen.getByRole('textbox'), 'Hei');
    expect(screen.getByRole('textbox')).toHaveValue('Hei');
    expect(onChange).toHaveBeenLastCalledWith('Hei');
  });
  it('greys out disabled selects', () => {
    render(SelectField, { label: 'Plan', disabled: true, value: '', options: [{ value: 'a', label: 'A' }] });
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByText('Plan').closest('.field')).toHaveClass('is-disabled');
  });
});

describe('ChoiceGroup', () => {
  it('toggles checkbox values', async () => {
    const onChange = vi.fn();
    render(ChoiceGroup, { type: 'checkbox', legend: 'Pick', value: ['a'], onChange, options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] });
    await userEvent.click(screen.getByLabelText('B'));
    expect(onChange).toHaveBeenCalledWith(['a', 'b']);
  });
});

describe('FormAlert', () => {
  it('only renders when there are errors', async () => {
    const { container, rerender } = render(FormAlert, { count: 0 });
    expect(container.querySelector('.form-alert')).toBeNull();
    await rerender({ count: 2 });
    expect(screen.getByRole('alert')).toHaveTextContent('2');
  });
});
