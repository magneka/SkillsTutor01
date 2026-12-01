import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Panel } from './panel';
import { Alert } from './alert';
import { Jumbotron } from './jumbotron';
import { Toaster } from './toaster';
import { UiStore } from '../../store/ui.store';
import { setup } from '../../testing/setup';

@Component({
  imports: [Panel, Alert, Jumbotron, Toaster],
  template: `
    <section ds-panel class="p1" variant="soft" [surface]="2" heading="Title" icon="user" footer="Foot">Body</section>
    <section ds-panel class="p2" [footer]="tpl">Only body</section>
    <ng-template #tpl><button>Edit</button></ng-template>
    <div ds-alert type="danger" heading="Oops" dismissible (dismissed)="gone = true">Broken</div>
    <section ds-jumbotron class="j1" full heading="Hero" eyebrow="Hi" text="Lead"></section>
    <section ds-jumbotron class="j2" variant="accent" size="sm" heading="Small"></section>
    <ds-toaster />`,
})
class Host { gone = false; ui = inject(UiStore); }

describe('Panels', () => {
  it('renders header, body, footer and the site surface class', async () => {
    const { $ } = await setup(Host);
    const p = $('.p1');
    expect([...p.classList]).toEqual(expect.arrayContaining(['panel', 'panel-soft', 'surface-2']));
    expect(p.querySelector('.panel-header')?.textContent).toContain('Title');
    expect(p.querySelector('.panel-header use')?.getAttribute('href')).toBe('#i-user');
    expect(p.querySelector('.panel-body')?.textContent).toContain('Body');
    expect(p.querySelector('.panel-footer')?.textContent).toContain('Foot');
    expect($('.p2 .panel-header')).toBeNull();
    expect($('.p2 .panel-footer button')?.textContent).toBe('Edit');
  });
  it('can be dismissed', async () => {
    const { $, cmp, click } = await setup(Host);
    const a = $('.alert');
    expect(a.classList).toContain('alert-danger');
    expect(a.getAttribute('role')).toBe('alert');
    expect(a.querySelector('.alert-title')?.textContent).toBe('Oops');
    await click(a.querySelector('.alert-close'));
    expect(a.style.display).toBe('none');
    expect(cmp.gone).toBe(true);
  });
  it('uses h1 for the full-width hero and h2 otherwise', async () => {
    const { $ } = await setup(Host);
    expect($('.j1').classList).toContain('jumbotron-full');
    expect($('.j1 .container-xl h1')?.textContent).toBe('Hero');
    expect($('.j1 .eyebrow')?.textContent).toBe('Hi');
    expect([...$('.j2').classList]).toEqual(expect.arrayContaining(['jumbotron-accent', 'jumbotron-sm']));
    expect($('.j2 h2')?.textContent).toBe('Small');
  });
  it('shows toasts in the design system style and closes them', async () => {
    const { $, $$, stable, click } = await setup(Host);
    const ui = TestBed.inject(UiStore);
    ui.success('Saved'); ui.error('Failed'); await stable();
    expect($$('.toast').length).toBe(2);
    expect($('.toast-success')?.textContent).toContain('Saved');
    expect($('.toast-danger')?.textContent).toContain('Failed');
    await click($('.toast .alert-close'));
    expect($$('.toast').length).toBe(1);
  });
});
