import { Component } from '@angular/core';
import { FontSpecimen } from './font-specimen';
import { setup } from '../../testing/setup';

@Component({
  imports: [FontSpecimen],
  template: `<ds-font-specimen class="a" family="Inter" role="Body" [weights]="[400, 700]" /><ds-font-specimen class="b" family="Mono" role="Code" [weights]="[400]" [italic]="false" />`,
})
class Host {}

describe('FontSpecimen', () => {
  it('renders each weight, with and without italics', async () => {
    const { $$ } = await setup(Host);
    const [a, b] = $$('.font-card');
    expect(a.querySelector('h3')?.textContent).toBe('Inter');
    expect(a.querySelectorAll('.weights > div').length).toBe(4);
    expect(a.querySelector('.weights small')?.textContent).toBe('400 Regular');
    expect(b.querySelectorAll('.weights > div').length).toBe(1);
  });
});
