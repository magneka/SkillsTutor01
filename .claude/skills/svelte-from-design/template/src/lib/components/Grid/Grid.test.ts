import { render } from '@testing-library/svelte';
import GridHarness from '../../../test/GridHarness.svelte';

describe('Grid', () => {
  it('maps breakpoint props to Bootstrap classes', () => {
    const { container } = render(GridHarness);
    const cols = container.querySelectorAll('.row > div');
    expect(container.querySelector('.container-xl')).toBeInTheDocument();
    expect(container.querySelector('.row')).toHaveClass('g-3');
    expect(cols[0]).toHaveClass('col-12', 'col-md-6', 'col-lg-auto', 'offset-md-3');
    expect(cols[1]).toHaveClass('col');
  });
});
