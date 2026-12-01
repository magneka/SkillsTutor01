import { flushSync } from 'svelte';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { text } from '../../../test/snippet';
import { toast } from '../../stores/ui.svelte';
import Panel from './Panel.svelte';
import Alert from './Alert.svelte';
import Jumbotron from './Jumbotron.svelte';
import Toaster from './Toaster.svelte';

describe('Panel', () => {
  it('renders header, body, footer and the site surface class', () => {
    const { container } = render(Panel, { variant: 'primary', surface: 2, title: 'Title', footer: 'Foot', children: text('Body') });
    expect(container.querySelector('section')).toHaveClass('panel', 'panel-primary', 'surface-2');
    expect(screen.getByText('Title')).toHaveClass('panel-header');
    expect(screen.getByText('Foot')).toHaveClass('panel-footer');
  });
});

describe('Alert', () => {
  it('can be dismissed', async () => {
    const onDismiss = vi.fn();
    render(Alert, { type: 'danger', title: 'Error', dismissible: true, onDismiss, children: text('Failed') });
    expect(screen.getByRole('alert')).toHaveClass('alert-danger');
    await userEvent.click(screen.getByRole('button'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe('Jumbotron', () => {
  it('uses h1 for the full-width hero and h2 otherwise', () => {
    render(Jumbotron, { full: true, variant: 'soft', title: 'Hero' });
    render(Jumbotron, { size: 'sm', title: 'Small' });
    expect(screen.getByRole('heading', { level: 1, name: 'Hero' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Small' }).closest('section')).toHaveClass('jumbotron-sm');
  });
});

describe('Toaster', () => {
  it('shows toasts in the design system style and closes them', async () => {
    render(Toaster);
    toast.success('Saved');
    flushSync();
    expect(screen.getByText('Saved').closest('.toast')).toHaveClass('toast-success');
    await userEvent.click(screen.getByRole('button', { name: 'Lukk' }));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });
});
