import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { h, ref } from 'vue';
import TextField from './TextField.vue';
import TextAreaField from './TextAreaField.vue';
import SelectField from './SelectField.vue';
import ChoiceGroup from './ChoiceGroup.vue';
import FormAlert from './FormAlert.vue';

describe('form fields', () => {
  it('shows help text, or the error instead of it, and marks required fields', async () => {
    const { rerender } = render(TextField, { props: { label: 'Name', required: true, help: 'Your name', modelValue: '' } });
    expect(screen.getByText('Your name')).toHaveClass('field-help');
    expect(screen.getByText('*')).toHaveClass('req');
    await rerender({ label: 'Name', required: true, help: 'Your name', error: 'Required', modelValue: '' });
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Required').closest('.field')).toHaveClass('is-invalid');
  });
  it('reports typed values through v-model', async () => {
    const v = ref('');
    render({ render: () => h(TextAreaField, { label: 'Msg', modelValue: v.value, 'onUpdate:modelValue': (x: string) => { v.value = x; } }) });
    await userEvent.type(screen.getByRole('textbox'), 'Hei');
    expect(screen.getByRole('textbox')).toHaveValue('Hei');
    expect(v.value).toBe('Hei');
  });
  it('passes input attributes through and greys out disabled selects', () => {
    render({ render: () => [
      h(TextField, { label: 'Mail', type: 'email', placeholder: 'you@', modelValue: '' }),
      h(SelectField, { label: 'Plan', disabled: true, modelValue: '', options: [{ value: 'a', label: 'A' }] }),
    ] });
    expect(screen.getByPlaceholderText('you@')).toHaveAttribute('type', 'email');
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByText('Plan').closest('.field')).toHaveClass('is-disabled');
  });
});

describe('ChoiceGroup', () => {
  it('toggles checkbox values', async () => {
    const onChange = vi.fn();
    render(ChoiceGroup, { props: { type: 'checkbox', legend: 'Pick', modelValue: ['a'], 'onUpdate:modelValue': onChange, options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] } });
    await userEvent.click(screen.getByLabelText('B'));
    expect(onChange).toHaveBeenCalledWith(['a', 'b']);
  });
});

describe('FormAlert', () => {
  it('only renders when there are errors', async () => {
    const { rerender } = render(FormAlert, { props: { count: 0 } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await rerender({ count: 2 });
    expect(screen.getByRole('alert')).toHaveTextContent('2');
  });
});
