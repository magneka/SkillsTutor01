import { render, screen } from '@testing-library/react';
import { FontSpecimen } from './FontSpecimen';

describe('FontSpecimen', () => {
  it('renders each weight, with and without italics', () => {
    const { container, rerender } = render(<FontSpecimen family="Inter" role="Body" weights={[300, 700]} />);
    expect(screen.getByRole('heading', { name: 'Inter' })).toBeInTheDocument();
    expect(container.querySelectorAll('.weights > div')).toHaveLength(4);
    rerender(<FontSpecimen family="Inter" role="Body" weights={[300, 700]} italic={false} />);
    expect(container.querySelectorAll('.weights > div')).toHaveLength(2);
  });
});
