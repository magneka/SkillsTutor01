import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { h } from 'vue';
import Button from './Button.vue';
import ButtonGroup from './ButtonGroup.vue';

describe('Button', () => {
  it('builds classes from variant, appearance and size', () => {
    render(Button, { props: { variant: 'danger', appearance: 'outline', size: 'lg', tooltip: 'Careful' }, slots: { default: 'Delete' } });
    const b = screen.getByRole('button', { name: 'Delete' });
    expect(b).toHaveClass('btn', 'btn-danger', 'btn-outline', 'btn-lg');
    expect(b).toHaveAttribute('data-tip', 'Careful');
  });
  it('shows the loading state and stays clickable only when enabled', async () => {
    const onClick = vi.fn();
    render({ render: () => [h(Button, { loading: true, onClick }, () => 'Save'), h(Button, { disabled: true, onClick }, () => 'Off')] });
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('is-loading');
    await userEvent.click(screen.getByRole('button', { name: 'Off' }));
    expect(onClick).not.toHaveBeenCalled();
  });
  it('groups buttons', () => {
    render({ render: () => h(ButtonGroup, { label: 'View' }, () => h(Button, null, () => 'Day')) });
    expect(screen.getByRole('group', { name: 'View' })).toHaveClass('btn-group');
  });
});
