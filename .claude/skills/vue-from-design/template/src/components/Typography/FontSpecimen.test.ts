import { render, screen } from '@testing-library/vue';
import FontSpecimen from './FontSpecimen.vue';

describe('FontSpecimen', () => {
  it('renders each weight, with and without italics', async () => {
    const { container, rerender } = render(FontSpecimen, { props: { family: 'Inter', role: 'Body', weights: [300, 700] } });
    expect(screen.getByRole('heading', { name: 'Inter' })).toBeInTheDocument();
    expect(container.querySelectorAll('.weights > div')).toHaveLength(4);
    await rerender({ family: 'Inter', role: 'Body', weights: [300, 700], italic: false });
    expect(container.querySelectorAll('.weights > div')).toHaveLength(2);
  });
});
