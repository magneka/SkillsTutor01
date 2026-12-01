import { Component } from '@angular/core';
import { GRID } from './grid';
import { setup } from '../../testing/setup';

@Component({
  imports: [GRID],
  template: `<div ds-container class="c"><div ds-row g="4" gy="2" class="r">
    <div ds-col xs="12" md="6" lg="4" offsetMd="3" class="a"></div><div ds-col class="b"></div><div ds-col xs="auto" class="d"></div>
    <div ds-col [spans]="{ xs: 6, xl: 3 }" class="e"></div></div></div><div ds-container fluid class="f"></div>`,
})
class Host {}

describe('Grid', () => {
  it('maps breakpoint props to Bootstrap classes', async () => {
    const { $ } = await setup(Host);
    expect($('.c').classList).toContain('container-xl');
    expect($('.f').classList).toContain('container-fluid');
    expect([...$('.r').classList]).toEqual(expect.arrayContaining(['row', 'g-4', 'gy-2']));
    expect([...$('.a').classList]).toEqual(expect.arrayContaining(['col-12', 'col-md-6', 'col-lg-4', 'offset-md-3']));
    expect($('.b').classList).toContain('col');
    expect($('.d').classList).toContain('col-auto');
    expect([...$('.e').classList]).toEqual(expect.arrayContaining(['col-6', 'col-xl-3']));
    // columns are direct children of the row (.row>* rules apply)
    expect($('.a').parentElement).toBe($('.r'));
  });
});
