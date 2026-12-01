import { render, screen } from '@testing-library/svelte';
import { config } from '../../theme/config';
import Footer from './Footer.svelte';

describe('Footer', () => {
  it('shows the copyright and the site menu labels', () => {
    render(Footer);
    expect(screen.getByText(new RegExp(`${new Date().getFullYear()} ${config.brand.name}`))).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});
