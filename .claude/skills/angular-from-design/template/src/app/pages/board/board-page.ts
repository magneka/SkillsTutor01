import { Component, computed, inject } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { LanguageStore } from '../../store/language.store';
import { BoardStore, type BoardCard, type BoardColumn } from '../../store/board.store';
import { Board } from '../../components/board/board';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-board-page', imports: [Board, PageShell, Demo], templateUrl: './board-page.html' })
export class BoardPage {
  protected readonly t = pageText('board', { nb, nn, en });
  protected readonly board = inject(BoardStore);
  protected readonly locale = inject(LanguageStore).locale;

  protected readonly columns = computed<BoardColumn[]>(() => [
    { key: 'todo', label: this.t('col.todo') }, { key: 'progress', label: this.t('col.progress'), limit: 3 },
    { key: 'review', label: this.t('col.review'), limit: 3 }, { key: 'done', label: this.t('col.done') },
  ]);
  /** Card titles live in the page's language files, so the demo is translated too. */
  protected readonly cards = computed<BoardCard[]>(() => this.board.cards().map((c) => ({ ...c, title: c.title ?? this.t(`cards.${c.id}`) })));
  protected readonly epicName = (e: string): string => this.t(`epics.${e}`, { defaultValue: e });

  /** Esc after a keyboard move: put the stored cards back, without the translated titles. */
  protected restore(cards: BoardCard[]): void { this.board.restoreCards(cards.map(({ title: _title, ...rest }) => rest)); }
}
