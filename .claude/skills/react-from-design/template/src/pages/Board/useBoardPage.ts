import { useMemo } from 'react';
import { usePageText } from '../../i18n/usePageText';
import { useAppDispatch, useAppSelector } from '../../reduxstore/hooks';
import { selectLocale } from '../../reduxstore/language/languageSlice';
import { moveCard, restoreCards, setBoardFilter, setCollapsed, setGroupBy, toggleLane, type BoardCard, type BoardColumn, type GroupBy } from '../../reduxstore/board/boardSlice';
import type { BoardMove } from '../../components/Board/Board';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useBoardPage() {
  const { t } = usePageText('board', { nb, nn, en });
  const dispatch = useAppDispatch();
  const locale = useAppSelector(selectLocale);
  const board = useAppSelector((s) => s.board);
  const columns: BoardColumn[] = useMemo(() => [
    { key: 'todo', label: t('col.todo') }, { key: 'progress', label: t('col.progress'), limit: 3 },
    { key: 'review', label: t('col.review'), limit: 3 }, { key: 'done', label: t('col.done') },
  ], [t]);
  // card titles live in the page's language files, so the demo is translated too
  const cards: BoardCard[] = useMemo(() => board.cards.map((c) => ({ ...c, title: c.title ?? t(`cards.${c.id}`) })), [board.cards, t]);
  return {
    t, locale, columns, cards, groupBy: board.groupBy, collapsed: board.collapsed, filter: board.filter,
    epicName: (e: string) => t(`epics.${e}`, { defaultValue: e }),
    onMove: (m: BoardMove) => dispatch(moveCard(m)),
    onRestore: (c: BoardCard[]) => dispatch(restoreCards(c.map(({ title: _title, ...rest }) => rest))),
    onGroupBy: (g: GroupBy) => dispatch(setGroupBy(g)),
    onToggleLane: (v: string) => dispatch(toggleLane(v)),
    onCollapse: (lanes: string[]) => dispatch(setCollapsed(lanes)),
    onFilter: (s: string) => dispatch(setBoardFilter(s)),
  };
}
