import { flushSync } from 'svelte';
import { render, screen } from '@testing-library/svelte';
import { ui } from '../../stores/ui.svelte';
import Spinner from './Spinner.svelte';
import LoadingOverlay from './LoadingOverlay.svelte';

describe('Spinner', () => {
  it('renders sizes, colours and dots', () => {
    render(Spinner, { size: 'lg', color: 'accent', label: 'A' });
    render(Spinner, { variant: 'dots', label: 'B' });
    expect(screen.getByRole('status', { name: 'A' })).toHaveClass('spinner', 'spinner-lg', 'spinner-accent');
    expect(screen.getByRole('status', { name: 'B' })).toHaveClass('dots');
  });
});

describe('LoadingOverlay', () => {
  it('shows over an inert page while loading', () => {
    const page = Object.assign(document.createElement('div'), { id: 'page', textContent: 'content' });
    document.body.append(page);
    render(LoadingOverlay);
    ui.showOverlay('Wait'); flushSync();
    expect(screen.getByText('Wait')).toBeInTheDocument();
    expect(page).toHaveAttribute('aria-busy', 'true');
    ui.hideOverlay(); flushSync();
    expect(page).not.toHaveAttribute('aria-busy');
    page.remove();
  });
});
