import { render, screen } from '@testing-library/vue';
import { h, nextTick } from 'vue';
import { useUiStore } from '../../stores/ui/ui';
import Spinner from './Spinner.vue';
import LoadingOverlay from './LoadingOverlay.vue';

describe('Spinner', () => {
  it('renders sizes, colours and dots', () => {
    render({ render: () => [h(Spinner, { size: 'lg', color: 'accent', label: 'A' }), h(Spinner, { variant: 'dots', label: 'B' })] });
    expect(screen.getByRole('status', { name: 'A' })).toHaveClass('spinner', 'spinner-lg', 'spinner-accent');
    expect(screen.getByRole('status', { name: 'B' })).toHaveClass('dots');
  });
});

describe('LoadingOverlay', () => {
  it('shows over an inert page while loading', async () => {
    render({ render: () => [h('div', { id: 'page' }, 'content'), h(LoadingOverlay)] });
    const ui = useUiStore();
    ui.showOverlay('Wait'); await nextTick();
    expect(screen.getByText('Wait')).toBeInTheDocument();
    expect(document.getElementById('page')).toHaveAttribute('aria-busy', 'true');
    ui.hideOverlay(); await nextTick();
    expect(document.getElementById('page')).not.toHaveAttribute('aria-busy');
  });
});
