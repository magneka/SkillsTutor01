import { render } from '@testing-library/vue';
import Icon from './Icon.vue';
import IconSprite from './IconSprite.vue';

describe('Icon', () => {
  it('references the sprite symbol and hides decorative icons', () => {
    const { container } = render(Icon, { props: { name: 'search' } });
    expect(container.querySelector('use')?.getAttribute('href')).toBe('#i-search');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
  it('labels meaningful icons', () => {
    const { getByRole } = render(Icon, { props: { name: 'info', label: 'Info' } });
    expect(getByRole('img', { name: 'Info' })).toBeInTheDocument();
  });
  it('renders every symbol in the sprite', () => {
    const { container } = render(IconSprite);
    expect(container.querySelectorAll('symbol').length).toBeGreaterThan(20);
  });
});
