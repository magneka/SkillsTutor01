import { pageText } from '../../lib/i18n/i18n.svelte';
import { language } from '../../lib/stores/language.svelte';
import { board, type BoardCard, type BoardColumn, type BoardMove, type GroupBy } from '../../lib/stores/board.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

/** Board page logic: columns and card titles from the page's language files, actions go to the board store. */
export function createBoardPage() {
  const t = pageText('board', { nb, nn, en });
  const columns = $derived<BoardColumn[]>([
    { key: 'todo', label: t('col.todo') }, { key: 'progress', label: t('col.progress'), limit: 3 },
    { key: 'review', label: t('col.review'), limit: 3 }, { key: 'done', label: t('col.done') },
  ]);
  // card titles live in the page's language files, so the demo is translated too
  const cards = $derived<BoardCard[]>(board.cards.map((c) => ({ ...c, title: c.title ?? t(`cards.${c.id}`) })));
  return {
    t,
    get locale() { return language.locale; },
    get columns() { return columns; },
    get cards() { return cards; },
    get groupBy() { return board.groupBy; },
    get collapsed() { return board.collapsed; },
    get filter() { return board.filter; },
    epicName: (e: string) => t(`epics.${e}`, { defaultValue: e }),
    onMove: (m: BoardMove) => board.moveCard(m),
    onRestore: (c: BoardCard[]) => board.restoreCards(c.map(({ title: _title, ...rest }) => rest)),
    onGroupBy: (g: GroupBy) => board.setGroupBy(g),
    onToggleLane: (v: string) => board.toggleLane(v),
    onCollapse: (lanes: string[]) => board.setCollapsed(lanes),
    onFilter: (s: string) => board.setFilter(s),
  };
}
