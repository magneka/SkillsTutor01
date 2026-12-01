import { Component } from '@angular/core';
import { Footer } from './footer';
import { config } from '../../theme/config';
import { setup } from '../../testing/setup';

@Component({ imports: [Footer], template: `<ds-footer />` })
class Host {}

describe('Footer', () => {
  it('shows the copyright and the site menu labels', async () => {
    const { $ } = await setup(Host);
    expect($('.footer-bottom').textContent).toContain(`${new Date().getFullYear()} ${config.brand.name}`);
    const label = config.nav.find((n) => n.children?.length)?.label ?? config.brand.name;
    expect($('.site-footer').textContent).toContain(label);
  });
});
