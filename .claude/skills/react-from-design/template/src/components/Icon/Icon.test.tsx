import { render } from '@testing-library/react';
import { Icon, IconSprite } from './Icon';

describe('Icon', () => {
  it('references the sprite symbol and hides decorative icons', () => {
    const { container } = render(<Icon name="search" />);
    expect(container.querySelector('use')?.getAttribute('href')).toBe('#i-search');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
  it('labels meaningful icons', () => {
    const { getByRole } = render(<Icon name="info" label="Info" />);
    expect(getByRole('img', { name: 'Info' })).toBeInTheDocument();
  });
  it('renders every symbol in the sprite', () => {
    const { container } = render(<IconSprite />);
    expect(container.querySelectorAll('symbol').length).toBeGreaterThan(20);
  });
});
