import { render, screen } from '@testing-library/svelte';
import Swatch from './Swatch.svelte';
import ScaleStrip from './ScaleStrip.svelte';
import SurfaceSwatch from './SurfaceSwatch.svelte';

describe('colour swatches', () => {
  it('shows the token and its live value', () => {
    document.documentElement.style.setProperty('--primary', '#123456');
    render(Swatch, { token: 'primary', label: 'Primary' });
    expect(screen.getByText('--primary')).toBeInTheDocument();
    expect(screen.getByText('#123456')).toBeInTheDocument();
  });
  it('renders the 10-step scale and site surfaces', () => {
    render(ScaleStrip, { name: 'primary' });
    render(SurfaceSwatch, { className: 'surface-1', label: 'Band', kind: 'band', bg: '#fff', fg: '#000' });
    expect(screen.getByRole('img').querySelectorAll('span')).toHaveLength(10);
    expect(screen.getByText('Band').parentElement).toHaveClass('surface-1');
  });
});
