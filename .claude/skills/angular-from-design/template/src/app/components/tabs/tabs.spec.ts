import { Component } from '@angular/core';
import { Tabs, type TabItem } from './tabs';
import { setup } from '../../testing/setup';

@Component({ imports: [Tabs], template: `<ds-tabs label="Demo" variant="pills" [items]="items" (changed)="last = $event" />` })
class Host {
  last = '';
  items: TabItem[] = [{ id: 'a', label: 'A', content: 'Alpha' }, { id: 'x', label: 'X', disabled: true }, { id: 'b', label: 'B', content: 'Beta' }];
}

describe('Tabs', () => {
  it('switches panels on click and ignores disabled tabs', async () => {
    const { $, $$, cmp, click } = await setup(Host);
    expect($('.tabs').classList).toContain('tabs-pills');
    const tabs = $$('[role=tab]');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect($('[role=tabpanel]:not([hidden])')?.textContent).toContain('Alpha');
    await click(tabs[1]);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    await click(tabs[2]);
    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect($('[role=tabpanel]:not([hidden])')?.textContent).toContain('Beta');
    expect(cmp.last).toBe('b');
  });
  it('moves with arrow keys and skips disabled tabs', async () => {
    const { $, $$, key } = await setup(Host);
    await key($('[role=tablist]'), 'ArrowRight');
    expect($$('[role=tab]')[2].getAttribute('aria-selected')).toBe('true');
    await key($('[role=tablist]'), 'ArrowRight');
    expect($$('[role=tab]')[0].getAttribute('aria-selected')).toBe('true');
    await key($('[role=tablist]'), 'End');
    expect($$('[role=tab]')[2].getAttribute('tabindex')).toBe('0');
  });
});
