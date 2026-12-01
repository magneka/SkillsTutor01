import { Component } from '@angular/core';
import { Swatch } from './swatch';
import { ScaleStrip } from './scale-strip';
import { SurfaceSwatch } from './surface-swatch';
import { setup } from '../../testing/setup';

@Component({
  imports: [Swatch, ScaleStrip, SurfaceSwatch],
  template: `<ds-swatch token="primary" label="Primary" /><ds-scale-strip name="accent" />
    <ds-surface-swatch className="surface-1" label="Hero band" kind="band" bg="#E4EDCB" fg="#111" />`,
})
class Host {}

describe('Colors', () => {
  it('shows the token and its live value', async () => {
    document.documentElement.style.setProperty('--primary', '#405b06');
    const { $ } = await setup(Host);
    expect($('.swatch-meta').textContent).toContain('--primary');
    expect($('.swatch-meta').textContent).toContain('#405B06');
  });
  it('renders the 10-step scale and site surfaces', async () => {
    const { $, $$ } = await setup(Host);
    expect($$('.scale-strip span').length).toBe(10);
    expect($('.scale-strip').getAttribute('aria-label')).toBe('accent 50–900');
    expect($('.surface-swatch').classList).toContain('surface-1');
    expect($('.surface-swatch').textContent).toContain('#E4EDCB / #111');
  });
});
