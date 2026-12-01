import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { text } from '../../../test/snippet';
import Button from './Button.svelte';
import ButtonGroup from './ButtonGroup.svelte';

describe('Button', () => {
  it('builds classes from variant, appearance and size', () => {
    render(Button, { variant: 'danger', appearance: 'outline', size: 'lg', tooltip: 'Careful', children: text('Delete') });
    const b = screen.getByRole('button', { name: 'Delete' });
    expect(b).toHaveClass('btn', 'btn-danger', 'btn-outline', 'btn-lg');
    expect(b).toHaveAttribute('data-tip', 'Careful');
  });
  it('shows the loading state and stays clickable only when enabled', async () => {
    const onclick = vi.fn();
    render(Button, { loading: true, onclick, children: text('Save') });
    render(Button, { disabled: true, onclick, children: text('Off') });
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('is-loading');
    await userEvent.click(screen.getByRole('button', { name: 'Off' }));
    expect(onclick).not.toHaveBeenCalled();
  });
  it('groups buttons', () => {
    render(ButtonGroup, { label: 'View', children: text('Day') });
    expect(screen.getByRole('group', { name: 'View' })).toHaveClass('btn-group');
  });
});
