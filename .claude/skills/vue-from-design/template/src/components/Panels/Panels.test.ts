import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { h, nextTick } from 'vue';
import Panel from './Panel.vue';
import Alert from './Alert.vue';
import Jumbotron from './Jumbotron.vue';
import Toaster from './Toaster.vue';
import { toast } from '../../stores/ui/ui';

describe('Panel', () => {
  it('renders header, body, footer and the site surface class', () => {
    const { container } = render(Panel, { props: { variant: 'primary', surface: 2, title: 'Title', footer: 'Foot' }, slots: { default: 'Body' } });
    expect(container.firstChild).toHaveClass('panel', 'panel-primary', 'surface-2');
    expect(screen.getByText('Title')).toHaveClass('panel-header');
    expect(screen.getByText('Foot')).toHaveClass('panel-footer');
  });
});

describe('Alert', () => {
  it('can be dismissed', async () => {
    const onDismiss = vi.fn();
    render(Alert, { props: { type: 'danger', title: 'Error', dismissible: true, onDismiss }, slots: { default: 'Failed' } });
    expect(screen.getByRole('alert')).toHaveClass('alert-danger');
    await userEvent.click(screen.getByRole('button'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe('Jumbotron', () => {
  it('uses h1 for the full-width hero and h2 otherwise', () => {
    render({ render: () => [h(Jumbotron, { full: true, variant: 'soft', title: 'Hero' }), h(Jumbotron, { size: 'sm', title: 'Small' })] });
    expect(screen.getByRole('heading', { level: 1, name: 'Hero' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Small' }).closest('section')).toHaveClass('jumbotron-sm');
  });
});

describe('Toaster', () => {
  it('shows toasts from the store in the design system style', async () => {
    render(Toaster);
    toast.success('Saved'); await nextTick();
    expect(screen.getByText('Saved').closest('.toast')).toHaveClass('toast-success');
    await userEvent.click(screen.getByRole('button'));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });
});
