import { DEMO_CARDS } from './demoCards';
import { applyMove, type BoardCard, type BoardMove, type GroupBy } from '../components/Board/boardModel';
export * from '../components/Board/boardModel';

/** Task board state: cards (in display order), grouping, collapsed lanes and filter. Kept here so moves survive navigation. */
export class BoardStore {
  cards = $state<BoardCard[]>(DEMO_CARDS.map((c) => ({ ...c })));
  groupBy = $state<GroupBy>('assignee');
  /** Lane values that are collapsed. */
  collapsed = $state<string[]>([]);
  filter = $state('');

  moveCard(m: BoardMove) { applyMove(this.cards, { ...m, groupBy: this.groupBy }); }
  /** Put the cards back (Esc while moving with the keyboard). */
  restoreCards(cards: BoardCard[]) { this.cards = cards; }
  setGroupBy(g: GroupBy) { this.groupBy = g; this.collapsed = []; }
  toggleLane(v: string) { this.collapsed = this.collapsed.includes(v) ? this.collapsed.filter((x) => x !== v) : [...this.collapsed, v]; }
  setCollapsed(lanes: string[]) { this.collapsed = lanes; }
  setFilter(s: string) { this.filter = s; }
}

export const board = new BoardStore();
