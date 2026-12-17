import { defineStore } from 'pinia';
import { DEMO_CARDS } from './demoCards';
import { applyMove, type BoardCard, type GroupBy } from '../../components/Board/boardModel';
export * from '../../components/Board/boardModel';

/** Task board: cards (in display order), grouping, collapsed lanes and filter. Kept in the store so moves survive navigation. */
export const useBoardStore = defineStore('board', {
  state: () => ({
    // a copy per store: moves mutate the cards
    cards: DEMO_CARDS.map((c) => ({ ...c, labels: c.labels && [...c.labels] })) as BoardCard[],
    groupBy: 'assignee' as GroupBy,
    collapsed: [] as string[],
    filter: '',
  }),
  actions: {
    moveCard(m: { id: string; status: string; lane?: string; beforeId?: string }) { applyMove(this.cards, { ...m, groupBy: this.groupBy }); },
    /** Put the cards back (Esc while moving with the keyboard). */
    restoreCards(cards: BoardCard[]) { this.cards = cards; },
    setGroupBy(groupBy: GroupBy) { this.groupBy = groupBy; this.collapsed = []; },
    toggleLane(lane: string) { this.collapsed = this.collapsed.includes(lane) ? this.collapsed.filter((x) => x !== lane) : [...this.collapsed, lane]; },
    setCollapsed(lanes: string[]) { this.collapsed = lanes; },
    setFilter(filter: string) { this.filter = filter; },
  },
});
