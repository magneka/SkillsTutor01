import { Component, inject, signal } from '@angular/core';
import { Board } from './board';
import { moved, type BoardCard, type BoardMove, type GroupBy } from './board-model';
import { LanguageStore } from '../../store/language.store';
import { setup } from '../../testing/setup';

const COLUMNS = [{ key: 'todo', label: 'To do' }, { key: 'doing', label: 'Doing', limit: 1 }, { key: 'done', label: 'Done' }];
const CARDS: BoardCard[] = [
  { id: 'K-1', title: 'First', status: 'todo', type: 'story', assignee: 'Ada', priority: 'high' },
  { id: 'K-2', title: 'Second', status: 'doing', type: 'bug', assignee: 'Ada' },
  { id: 'K-3', title: 'Third', status: 'doing', type: 'task', assignee: 'Alan', epic: 'search' },
];

@Component({
  imports: [Board],
  template: `<ds-board [columns]="columns" [cards]="cards()" [groupBy]="groupBy()" [collapsed]="collapsed()" [filter]="filter()"
    (move)="onMove($event)" (restore)="cards.set($event)" (groupByChange)="groupBy.set($event)" (toggleLane)="toggle($event)"
    (collapsedChange)="collapsed.set($event)" (filterChange)="filter.set($event)" />`,
})
class Host {
  columns = COLUMNS;
  cards = signal(CARDS);
  groupBy = signal<GroupBy>('assignee');
  collapsed = signal<string[]>([]);
  filter = signal('');
  constructor() { inject(LanguageStore).set('en'); } // TestBed gives each test a fresh store (nb)
  onMove(m: BoardMove): void { this.cards.set(moved(this.cards(), { ...m, groupBy: this.groupBy() })); }
  toggle(v: string): void { this.collapsed.update((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v])); }
}

async function make() {
  const r = await setup(Host);
  const card = (id: string) => r.$(`.board-card[data-id="${id}"]`);
  const cellOf = (id: string) => card(id).closest('ul')!.getAttribute('aria-label');
  const regions = () => r.$$('section.board-lane').map((s) => s.getAttribute('aria-label'));
  /** Press keys on the focused element, one at a time, letting the view update in between. */
  const press = async (...keys: string[]) => { for (const k of keys) await r.key(document.activeElement, k); };
  const laneButton = (name: string) => r.$$<HTMLButtonElement>('.board-lane-head button').find((b) => b.querySelector('.board-lane-name')?.textContent === name)!;
  return { ...r, card, cellOf, regions, press, laneButton };
}

describe('Board', () => {
  it('renders a lane per assignee and flags a column over its limit', async () => {
    const { regions, $$, cellOf } = await make();
    expect(regions()).toEqual(['Ada', 'Alan']);
    const doing = $$('.board-col-head').find((h) => h.textContent?.includes('Doing'))!;
    expect(doing.classList).toContain('is-over-limit');
    expect(cellOf('K-1')).toBe('Ada, To do');
  });

  it('moves a card with the keyboard and announces where it is', async () => {
    const { card, cellOf, press, cmp, $ } = await make();
    card('K-1').focus();
    await press(' ', 'ArrowRight');
    expect(cellOf('K-1')).toBe('Ada, Doing');
    expect(document.activeElement).toBe(card('K-1'));
    await press('ArrowDown');
    expect(cellOf('K-1')).toBe('Ada, Doing'); // first down within the cell
    await press('ArrowDown', ' ');
    expect(cellOf('K-1')).toBe('Alan, Doing');
    expect(cmp.cards().find((c) => c.id === 'K-1')).toMatchObject({ status: 'doing', assignee: 'Alan' });
    expect($('[aria-live]').textContent).toContain('K-1 dropped. Doing, Alan, position 1 of 2');
  });

  it('cancels a keyboard move with Escape', async () => {
    const { card, cellOf, press } = await make();
    card('K-1').focus();
    await press(' ', 'ArrowRight', 'ArrowRight', 'Escape');
    expect(cellOf('K-1')).toBe('Ada, To do');
    expect(document.activeElement).toBe(card('K-1'));
  });

  it('collapses a lane, regroups and filters', async () => {
    const { laneButton, click, $, $$, regions, stable, type } = await make();
    await click(laneButton('Ada'));
    expect(laneButton('Ada').getAttribute('aria-expanded')).toBe('false');
    const select = $<HTMLSelectElement>('.board-toolbar select');
    select.value = 'epic'; select.dispatchEvent(new Event('change')); await stable();
    expect(regions()).toEqual(['search', 'No epic']);
    await type($('.board-toolbar input[type=search]'), 'third');
    expect($$('.board-card')).toHaveLength(1);
    expect($('.board-toolbar .badge').textContent).toContain('1 issue');
  });

  it('opens a card and moves it from the dialog', async () => {
    const { card, click, $, $$, cellOf } = await make();
    await click(card('K-1'));
    const dialog = $<HTMLDialogElement>('dialog');
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('.board-details')?.textContent).toContain('High');
    await click($$<HTMLButtonElement>('dialog .modal-footer button').find((b) => b.textContent?.trim() === 'Done')!);
    expect(dialog.open).toBe(false);
    expect(cellOf('K-1')).toBe('Ada, Done');
  });
});
