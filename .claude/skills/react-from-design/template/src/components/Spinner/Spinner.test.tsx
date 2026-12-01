import { render, screen, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { makeStore } from '../../reduxstore/store';
import { showOverlay, hideOverlay } from '../../reduxstore/ui/uiSlice';
import { Spinner } from './Spinner';
import { LoadingOverlay } from './LoadingOverlay';

describe('Spinner', () => {
  it('renders sizes, colours and dots', () => {
    render(<><Spinner size="lg" color="accent" label="A" /><Spinner variant="dots" label="B" /></>);
    expect(screen.getByRole('status', { name: 'A' })).toHaveClass('spinner', 'spinner-lg', 'spinner-accent');
    expect(screen.getByRole('status', { name: 'B' })).toHaveClass('dots');
  });
});

describe('LoadingOverlay', () => {
  it('shows over an inert page while loading', () => {
    const store = makeStore();
    render(<Provider store={store}><div id="page">content</div><LoadingOverlay /></Provider>);
    act(() => { store.dispatch(showOverlay('Wait')); });
    expect(screen.getByText('Wait')).toBeInTheDocument();
    expect(document.getElementById('page')).toHaveAttribute('aria-busy', 'true');
    act(() => { store.dispatch(hideOverlay()); });
    expect(document.getElementById('page')).not.toHaveAttribute('aria-busy');
  });
});
