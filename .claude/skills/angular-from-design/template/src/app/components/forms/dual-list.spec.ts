import { Component, signal } from '@angular/core';
import { DualList, type DualListOption } from './dual-list';
import { setup } from '../../testing/setup';

const OPTS: DualListOption[] = [{ value: 'a', label: 'Anna' }, { value: 'b', label: 'Bjørn' }, { value: 'c', label: 'Cato' }, { value: 'd', label: 'Dina', disabled: true }, { value: 'l', label: 'Lars', locked: true }];

@Component({
  imports: [DualList],
  template: `<ds-dual-list label="Team" [options]="opts" [(value)]="value" [ordered]="ordered()" [error]="error()" [disabled]="off()" (blurred)="blurs = blurs + 1" />`,
})
class Host { opts = OPTS; value = signal<string[]>(['l']); ordered = signal(false); error = signal<string | undefined>(undefined); off = signal(false); blurs = 0; }

async function make() {
  const r = await setup(Host);
  const pane = (k: 'a' | 'b') => r.$(`.dl-${k}`);
  const items = (k: 'a' | 'b') => [...pane(k).querySelectorAll('[role=option]')] as HTMLElement[];
  const labels = (k: 'a' | 'b') => items(k).map((li) => li.textContent?.trim());
  const btn = (act: string) => r.$<HTMLButtonElement>(`[data-dl=${act}]`);
  return { ...r, pane, items, labels, btn };
}

describe('DualList', () => {
  it('moves the selected items to the chosen list and back', async () => {
    const { items, labels, btn, click, cmp } = await make();
    await click(items('a')[0]);
    expect(items('a')[0].getAttribute('aria-selected')).toBe('true');
    await click(btn('add'));
    expect(cmp.value()).toEqual(['l', 'a']);
    expect(labels('b')).toEqual(['Lars', 'Anna']);
    expect(items('b')[1].getAttribute('aria-selected')).toBe('true'); // moved items stay selected
    await click(btn('remove'));
    expect(cmp.value()).toEqual(['l']);
  });
  it('disables the buttons that have nothing to do', async () => {
    const { btn } = await make();
    expect(btn('add').disabled).toBe(true);
    expect(btn('remove').disabled).toBe(true);
    expect(btn('removeAll').disabled).toBe(true); // only a locked item is chosen
    expect(btn('addAll').disabled).toBe(false);
  });
  it('filters a list and moves only the visible items with Add all', async () => {
    const { $, labels, btn, click, type, cmp } = await make();
    await type($('.dl-a .dl-filter'), 'n');
    expect(labels('a')).toEqual(['Anna', 'Bjørn', 'Dina']);
    expect($('.dl-a .dl-count').textContent).toBe('3 / 4');
    await click(btn('addAll'));
    expect(cmp.value()).toEqual(['l', 'a', 'b']);
  });
  it('supports the keyboard: arrows, Space, Shift+arrow, Enter, Ctrl+A and Delete', async () => {
    const { $, key, cmp, stable } = await make();
    const list = $('.dl-a .dl-list');
    list.dispatchEvent(new FocusEvent('focus')); await stable();
    await key(list, ' ');
    await key(list, 'ArrowDown', { shiftKey: true });
    await key(list, 'Enter');
    expect(cmp.value()).toEqual(['l', 'a', 'b']);
    const b = $('.dl-b .dl-list');
    await key(b, 'a', { ctrlKey: true });
    await key(b, 'Delete');
    expect(cmp.value()).toEqual(['l']);
  });
  it('moves an item with a double-click', async () => {
    const { items, cmp, stable } = await make();
    items('a')[2].dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await stable();
    expect(cmp.value()).toEqual(['l', 'c']);
  });
  it('keeps locked items chosen and disabled items unpicked', async () => {
    const { items, btn, click, cmp } = await make();
    await click(btn('addAll'));
    expect(cmp.value()).toEqual(['l', 'a', 'b', 'c']);
    expect(items('a').map((i) => i.getAttribute('aria-disabled'))).toEqual(['true']);
    await click(btn('removeAll'));
    expect(cmp.value()).toEqual(['l']);
  });
  it('reorders chosen items when ordered', async () => {
    const { items, btn, click, cmp, stable } = await make();
    cmp.ordered.set(true); cmp.value.set(['a', 'b', 'c']); await stable();
    await click(items('b')[2]);
    await click(btn('up'));
    expect(cmp.value()).toEqual(['a', 'c', 'b']);
    await click(btn('down'));
    expect(cmp.value()).toEqual(['a', 'b', 'c']);
  });
  it('shows the error state and greys out when disabled', async () => {
    const { $, btn, cmp, stable } = await make();
    cmp.error.set('Choose one'); await stable();
    expect($('.field').classList).toContain('is-invalid');
    expect($('.dl-b .dl-list').getAttribute('aria-invalid')).toBe('true');
    expect($('.field-error').textContent).toBe('Choose one');
    cmp.off.set(true); await stable();
    expect($('.dual-list').classList).toContain('is-disabled');
    expect(btn('addAll').disabled).toBe(true);
    expect($('.dl-a .dl-list').getAttribute('tabindex')).toBe('-1');
  });
});
