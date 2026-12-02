import { render } from '@testing-library/vue';
import { h } from 'vue';
import Container from './Container.vue';
import Row from './Row.vue';
import Col from './Col.vue';

describe('Grid', () => {
  it('maps breakpoint props to Bootstrap classes', () => {
    const { container } = render({ render: () => h(Container, null, () => h(Row, { g: 3 }, () => [
      h(Col, { xs: 12, md: 6, lg: 'auto', offsetMd: 3 }, () => 'A'), h(Col, null, () => 'B'),
    ])) });
    const cols = container.querySelectorAll('.row > div');
    expect(container.querySelector('.row')).toHaveClass('g-3');
    expect(cols[0]).toHaveClass('col-12', 'col-md-6', 'col-lg-auto', 'offset-md-3');
    expect(cols[0]).not.toHaveClass('col');
    expect(cols[1]).toHaveClass('col');
  });
});
