import { render, screen } from '@testing-library/svelte';
import Icon from './Icon.svelte';
import { ICONS, SPRITE } from './icons';

describe('Icon', () => {
  it('references the sprite symbol and hides decorative icons', () => {
    const { container } = render(Icon, { name: 'search' });
    expect(container.querySelector('use')?.getAttribute('href')).toBe('#i-search');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
  it('labels meaningful icons', () => {
    render(Icon, { name: 'info', label: 'Info' });
    expect(screen.getByRole('img', { name: 'Info' })).toBeInTheDocument();
  });
  it('puts every icon in the sprite', () => {
    const div = document.createElement('div');
    div.innerHTML = SPRITE;
    expect(div.querySelectorAll('symbol')).toHaveLength(Object.keys(ICONS).length);
    expect(Object.keys(ICONS).length).toBeGreaterThan(20);
  });
});
