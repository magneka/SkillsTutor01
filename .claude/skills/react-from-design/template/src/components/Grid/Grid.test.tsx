import { render } from '@testing-library/react';
import { Col, Container, Row } from './Grid';

describe('Grid', () => {
  it('maps breakpoint props to Bootstrap classes', () => {
    const { container } = render(<Container><Row g={3}><Col xs={12} md={6} lg="auto" offsetMd={3}>A</Col><Col>B</Col></Row></Container>);
    const cols = container.querySelectorAll('.row > div');
    expect(container.querySelector('.row')).toHaveClass('g-3');
    expect(cols[0]).toHaveClass('col-12', 'col-md-6', 'col-lg-auto', 'offset-md-3');
    expect(cols[1]).toHaveClass('col');
  });
});
