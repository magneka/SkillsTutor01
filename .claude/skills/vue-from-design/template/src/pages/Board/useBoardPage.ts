import { computed } from 'vue';
import { usePageText } from '../../i18n/usePageText';
import { useLanguageStore } from '../../stores/language/language';
import { useBoardStore, type BoardCard, type BoardColumn } from '../../stores/board/board';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useBoardPage() {
  const { t } = usePageText('board', { nb, nn, en });
  const board = useBoardStore();
  const language = useLanguageStore();
  const columns = computed<BoardColumn[]>(() => [
    { key: 'todo', label: t('col.todo') }, { key: 'progress', label: t('col.progress'), limit: 3 },
    { key: 'review', label: t('col.review'), limit: 3 }, { key: 'done', label: t('col.done') },
  ]);
  // card titles live in the page's language files, so the demo is translated too
  const cards = computed<BoardCard[]>(() => board.cards.map((c) => ({ ...c, title: c.title ?? t(`cards.${c.id}`) })));
  const epicName = (e: string) => t(`epics.${e}`, { defaultValue: e });
  /** Esc after a keyboard move: put the cards back, without the translated titles. */
  const restore = (c: BoardCard[]) => board.restoreCards(c.map(({ title: _title, ...rest }) => rest));
  return { t, board, language, columns, cards, epicName, restore };
}
