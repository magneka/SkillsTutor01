import { Component, inject } from '@angular/core';
import { Spinner } from './spinner';
import { LoadingOverlay } from './loading-overlay';
import { UiStore } from '../../store/ui.store';
import { setup } from '../../testing/setup';

@Component({
  imports: [Spinner, LoadingOverlay],
  template: `<ds-spinner class="s1" size="lg" color="accent" label="Wait" /><ds-spinner class="s2" variant="dots" />
    <div id="page"><p>content</p></div><ds-loading-overlay />`,
})
class Host { ui = inject(UiStore); }

describe('Spinner', () => {
  it('renders sizes, colours and dots', async () => {
    const { $ } = await setup(Host);
    expect([...$('.s1').classList]).toEqual(expect.arrayContaining(['spinner', 'spinner-lg', 'spinner-accent']));
    expect($('.s1').getAttribute('role')).toBe('status');
    expect($('.s1').getAttribute('aria-label')).toBe('Wait');
    expect($('.s2').classList).toContain('dots');
    expect($('.s2').querySelectorAll('i').length).toBe(3);
  });
  it('shows over an inert page while loading', async () => {
    const { $, cmp, stable } = await setup(Host);
    cmp.ui.showOverlay('Loading data'); await stable();
    expect($('.overlay').classList).toContain('show');
    expect($('.overlay-text')?.textContent).toBe('Loading data');
    expect(($('#page') as HTMLElement & { inert: boolean }).inert).toBe(true);
    cmp.ui.hideOverlay(); await stable();
    expect($('.overlay').classList).not.toContain('show');
    expect(($('#page') as HTMLElement & { inert: boolean }).inert).toBe(false);
  });
});
