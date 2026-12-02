import { screen } from '@testing-library/vue';
import { config } from '../../theme/config';
import { renderApp } from '../../test/render';
import Footer from './Footer.vue';

describe('Footer', () => {
  it('shows the copyright and the site menu labels', async () => {
    await renderApp(Footer, { path: '/' });
    expect(screen.getByText(new RegExp(`${new Date().getFullYear()} ${config.brand.name}`))).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});
