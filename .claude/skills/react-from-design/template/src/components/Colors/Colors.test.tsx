import { render, screen } from '@testing-library/react';
import { Swatch, ScaleStrip, SurfaceSwatch } from './Swatch';

describe('colour swatches', () => {
  it('shows the token and its live value', () => {
    document.documentElement.style.setProperty('--primary', '#123456');
    render(<Swatch token="primary" label="Primary" />);
    expect(screen.getByText('--primary')).toBeInTheDocument();
    expect(screen.getByText('#123456')).toBeInTheDocument();
  });
  it('renders the 10-step scale and site surfaces', () => {
    render(<><ScaleStrip name="primary" /><SurfaceSwatch className="surface-1" label="Band" kind="band" bg="#fff" fg="#000" /></>);
    expect(screen.getByRole('img').querySelectorAll('span')).toHaveLength(10);
    expect(screen.getByText('Band').parentElement).toHaveClass('surface-1');
  });
});
