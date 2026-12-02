import { render, screen } from '@testing-library/vue';
import { h } from 'vue';
import Swatch from './Swatch.vue';
import ScaleStrip from './ScaleStrip.vue';
import SurfaceSwatch from './SurfaceSwatch.vue';

describe('colour swatches', () => {
  it('shows the token and its live value', async () => {
    document.documentElement.style.setProperty('--primary', '#123456');
    render(Swatch, { props: { token: 'primary', label: 'Primary' } });
    expect(screen.getByText('--primary')).toBeInTheDocument();
    expect(await screen.findByText('#123456')).toBeInTheDocument();
  });
  it('renders the 10-step scale and site surfaces', () => {
    render({ render: () => [h(ScaleStrip, { name: 'primary' }), h(SurfaceSwatch, { surface: 'surface-1', label: 'Band', kind: 'band', bg: '#fff', fg: '#000' })] });
    expect(screen.getByRole('img').querySelectorAll('span')).toHaveLength(10);
    expect(screen.getByText('Band').parentElement).toHaveClass('surface-1');
  });
});
