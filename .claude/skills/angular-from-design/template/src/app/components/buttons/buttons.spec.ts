import { Component, signal } from '@angular/core';
import { Button } from './button';
import { ButtonGroup } from './button-group';
import { setup } from '../../testing/setup';

@Component({
  imports: [Button, ButtonGroup],
  template: `
    <button ds-button class="b1" variant="danger" appearance="outline" size="sm" icon="plus" tooltip="Tip">Delete</button>
    <button ds-button class="b2" [loading]="loading()" [disabled]="off()" (click)="clicks = clicks + 1">Save</button>
    <a ds-button class="b3" href="#x" iconOnly icon="edit" aria-label="Edit"></a>
    <div ds-button-group label="View"><button ds-button>Day</button><button ds-button>Week</button></div>`,
})
class Host { loading = signal(false); off = signal(false); clicks = 0; }

describe('Button', () => {
  it('builds classes from variant, appearance and size', async () => {
    const { $ } = await setup(Host);
    const b = $('.b1');
    for (const c of ['btn', 'btn-danger', 'btn-outline', 'btn-sm', 'b1']) expect(b.classList).toContain(c);
    expect(b.getAttribute('type')).toBe('button');
    expect(b.getAttribute('data-tip')).toBe('Tip');
    expect(b.querySelector('use')?.getAttribute('href')).toBe('#i-plus');
    expect($('.b3').classList).toContain('btn-icon');
    expect($('.b3').hasAttribute('type')).toBe(false);
  });
  it('shows the loading state and stays clickable only when enabled', async () => {
    const { $, cmp, stable, click } = await setup(Host);
    cmp.loading.set(true); await stable();
    expect($('.b2').classList).toContain('is-loading');
    expect($('.b2').getAttribute('aria-busy')).toBe('true');
    await click($('.b2'));
    expect(cmp.clicks).toBe(1);
    cmp.off.set(true); await stable();
    await click($('.b2'));
    expect(cmp.clicks).toBe(1);
  });
  it('groups buttons', async () => {
    const { $ } = await setup(Host);
    const g = $('.btn-group');
    expect(g.getAttribute('role')).toBe('group');
    expect(g.getAttribute('aria-label')).toBe('View');
    expect(g.querySelectorAll('.btn').length).toBe(2);
  });
});
