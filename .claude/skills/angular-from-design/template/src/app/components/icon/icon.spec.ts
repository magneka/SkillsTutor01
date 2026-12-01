import { Component } from '@angular/core';
import { Icon } from './icon';
import { ICONS, SPRITE } from './icons';
import { setup } from '../../testing/setup';

@Component({ imports: [Icon], template: `<svg ds-icon name="search" class="a"></svg><svg ds-icon name="x" label="Close" class="b"></svg>` })
class Host {}

describe('Icon', () => {
  it('references the sprite symbol and hides decorative icons', async () => {
    const { $ } = await setup(Host);
    const svg = $('svg.a');
    expect(svg.classList).toContain('icon');
    expect(svg.querySelector('use')?.getAttribute('href')).toBe('#i-search');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });
  it('labels meaningful icons', async () => {
    const { $ } = await setup(Host);
    expect($('svg.b').getAttribute('role')).toBe('img');
    expect($('svg.b').getAttribute('aria-label')).toBe('Close');
    expect($('svg.b').hasAttribute('aria-hidden')).toBe(false);
  });
  it('puts every icon in the sprite', () => {
    for (const n of Object.keys(ICONS)) expect(SPRITE).toContain(`id="i-${n}"`);
  });
});
