import { Injectable, signal } from '@angular/core';
import { DEMO_CARDS } from './demo-cards';
import { moved, type BoardCard, type BoardMove, type GroupBy } from '../components/board/board-model';
export * from '../components/board/board-model';

/** Board state: cards, grouping, collapsed lanes and filter. A root store, so moves are kept when you leave the page. <ds-board> is presentational. */
@Injectable({ providedIn: 'root' })
export class BoardStore {
  readonly cards = signal<BoardCard[]>(DEMO_CARDS);
  readonly groupBy = signal<GroupBy>('assignee');
  /** Lane values that are collapsed. */
  readonly collapsed = signal<string[]>([]);
  readonly filter = signal('');

  moveCard(m: BoardMove): void { this.cards.set(moved(this.cards(), { ...m, groupBy: this.groupBy() })); }
  /** Put the cards back (Esc while moving with the keyboard). */
  restoreCards(cards: BoardCard[]): void { this.cards.set(cards); }
  setGroupBy(g: GroupBy): void { this.groupBy.set(g); this.collapsed.set([]); }
  toggleLane(v: string): void { this.collapsed.update((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v])); }
  setCollapsed(lanes: string[]): void { this.collapsed.set(lanes); }
  setFilter(s: string): void { this.filter.set(s); }
}
