import { Component, signal } from '@angular/core';
import { MediaCard } from './media-card';
import { Lightbox } from './lightbox';
import { ContextMenu, type MenuItem } from './context-menu';
import { setup } from '../../testing/setup';

@Component({
  imports: [MediaCard, Lightbox, ContextMenu],
  template: `
    <ds-media-card src="a.svg" alt="A" heading="Fjord" caption="Nice" ratio="16/9" variant="framed" (opened)="log.push('open')" (menu)="log.push('menu:' + $event.x)" />
    <ds-lightbox [images]="images" [index]="index()" (indexChange)="index.set($event)" (closed)="index.set(null)" />
    <ds-context-menu [at]="at()" [items]="items" (selected)="log.push('pick:' + $event)" (closed)="at.set(null)" />`,
})
class Host {
  log: string[] = [];
  index = signal<number | null>(null);
  at = signal<{ x: number; y: number } | null>(null);
  images = [{ src: '1.svg', alt: 'One', title: 'One' }, { src: '2.svg', alt: 'Two', title: 'Two' }];
  items: MenuItem[] = [{ id: 'open', label: 'Open', icon: 'external' }, { id: 'copy', label: 'Copy' }];
}

describe('Media', () => {
  it('opens on click and reports right clicks', async () => {
    const { $, cmp, click, stable } = await setup(Host);
    expect($('.media-card').classList).toContain('media-framed');
    expect($('.media-frame').getAttribute('aria-label')).toBe('Open image: Fjord');
    await click($('.media-frame'));
    $('.media-frame').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 42, clientY: 7 })); await stable();
    expect(cmp.log).toEqual(['open', 'menu:42']);
  });
  it('steps through images', async () => {
    const { $, cmp, stable, click } = await setup(Host);
    cmp.index.set(0); await stable();
    const d = $<HTMLDialogElement>('dialog.lightbox');
    expect(d.open).toBe(true);
    expect(d.querySelector('img')?.getAttribute('src')).toBe('1.svg');
    await click(d.querySelector('.lb-next'));
    expect(cmp.index()).toBe(1);
    await click(d.querySelector('.lb-next'));
    expect(cmp.index()).toBe(0);
    await click(d.querySelector('.lb-close'));
    expect(d.open).toBe(false);
  });
  it('selects an item and closes', async () => {
    const { $, $$, cmp, stable, click } = await setup(Host);
    expect($('.ctx-menu')).toBeNull();
    cmp.at.set({ x: 10, y: 10 }); await stable();
    expect($$('.ctx-menu [role=menuitem]').length).toBe(2);
    await click($$('.ctx-menu [role=menuitem]')[1]);
    expect(cmp.log).toEqual(['pick:copy']);
    expect($('.ctx-menu')).toBeNull();
  });
});
