import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import '../../i18n/i18n';
import { TextField, SelectField, TextAreaField } from './Field';
import { ChoiceGroup } from './ChoiceGroup';
import { FormAlert } from './FormAlert';

describe('form fields', () => {
  it('shows help text, or the error instead of it, and marks required fields', () => {
    const { rerender } = render(<TextField label="Name" required help="Your name" value="" onChange={() => {}} />);
    expect(screen.getByText('Your name')).toHaveClass('field-help');
    expect(screen.getByText('*')).toHaveClass('req');
    rerender(<TextField label="Name" required help="Your name" error="Required" value="" onChange={() => {}} />);
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Required').closest('.field')).toHaveClass('is-invalid');
  });
  it('reports typed values', async () => {
    const Wrap = () => { const [v, setV] = useState(''); return <TextAreaField label="Msg" value={v} onChange={setV} />; };
    render(<Wrap />);
    await userEvent.type(screen.getByRole('textbox'), 'Hei');
    expect(screen.getByRole('textbox')).toHaveValue('Hei');
  });
  it('greys out disabled selects', () => {
    render(<SelectField label="Plan" disabled value="" options={[{ value: 'a', label: 'A' }]} onChange={() => {}} />);
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByText('Plan').closest('.field')).toHaveClass('is-disabled');
  });
});

describe('ChoiceGroup', () => {
  it('toggles checkbox values', async () => {
    const onChange = vi.fn();
    render(<ChoiceGroup type="checkbox" legend="Pick" value={['a']} onChange={onChange} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />);
    await userEvent.click(screen.getByLabelText('B'));
    expect(onChange).toHaveBeenCalledWith(['a', 'b']);
  });
});

describe('FormAlert', () => {
  it('only renders when there are errors', () => {
    const { container, rerender } = render(<FormAlert count={0} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<FormAlert count={2} />);
    expect(screen.getByRole('alert')).toHaveTextContent('2');
  });
});
