import { Component, ElementRef, afterRenderEffect, computed, inject, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icons';
import { Modal } from '../modal/modal';
import { commonText } from '../../i18n/i18n';
import { uniqueId } from '../util';
import { laneOf, lanesFor, moved, type BoardCard, type BoardColumn, type BoardMove, type GroupBy, type IssueType, type Priority } from './board-model';

export type { BoardCard, BoardColumn, BoardMove, GroupBy } from './board-model';

const TYPE_ICON: Record<IssueType, IconName> = { story: 'bookmark', bug: 'bug', task: 'check' };
const PRIO_ICON: Record<Priority, IconName> = { highest: 'chevrons', high: 'chevron', medium: 'equal', low: 'chevron' };
const TONES = ['primary', 'accent', 'extra1', 'extra2', 'secondary'];
const tone = (s: string) => TONES[[...s].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TONES.length];
const cellKey = (lane: string, col: string) => `${lane}\u0000${col}`;
const GROUPS: GroupBy[] = ['assignee', 'epic', 'priority', ''];

/**
 * Task board with swimlanes: status columns with WIP limits, lanes grouped by assignee, epic or priority.
 * Drag and drop between columns and lanes; keyboard: arrows move focus, Space picks up / drops, arrows move, Esc cancels,
 * Enter or click opens the card (with move buttons for touch). Controlled: state lives in the caller (BoardStore).
 */
@Component({ selector: 'ds-board', imports: [Icon, Modal, NgTemplateOutlet], templateUrl: './board.html' })
export class Board {
  readonly columns = input.required<BoardColumn[]>();
  /** Cards in display order. `title` is shown as is. */
  readonly cards = input.required<BoardCard[]>();
  readonly groupBy = input<GroupBy>('assignee');
  /** Lane values that are collapsed. */
  readonly collapsed = input<string[]>([]);
  readonly filter = input('');
  readonly locale = input<string>();
  /** Display name for an epic value (epics can be keys). Defaults to the value. */
  readonly epicName = input<(epic: string) => string>((e) => e);

  readonly move = output<BoardMove>();
  /** Put back the cards as they were before a keyboard move (Esc). */
  readonly restore = output<BoardCard[]>();
  readonly groupByChange = output<GroupBy>();
  readonly toggleLane = output<string>();
  /** Collapse all (the lane values) or expand all ([]). */
  readonly collapsedChange = output<string[]>();
  readonly filterChange = output<string>();

  protected readonly t = commonText();
  protected readonly uid = uniqueId('bd');
  protected readonly groups = GROUPS;
  protected readonly typeIcon = TYPE_ICON;
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly grabbed = signal<string | null>(null);
  #snapshot: BoardCard[] | null = null;
  /** Card to focus after the next render (a new object each time, so the same card can be asked for twice). */
  readonly #focus = signal<{ id: string } | null>(null);
  protected readonly announce = signal('');
  protected readonly open = signal<string | null>(null);
  protected readonly drag = signal<string | null>(null);
  protected readonly over = signal<string | null>(null);

  readonly #term = computed(() => this.filter().trim().toLowerCase());
  protected readonly allLanes = computed(() => lanesFor(this.cards(), this.groupBy(), this.locale()));
  protected readonly shown = computed(() => this.cards().filter((c) => this.#match(c)));
  protected readonly lanes = computed(() => { const s = this.shown(), g = this.groupBy(); return this.allLanes().filter((v) => !this.#term() || s.some((c) => laneOf(c, g) === v)); });
  readonly #openLanes = computed(() => this.lanes().filter((v) => !this.collapsed().includes(v)));
  /** Shown cards per lane + column. */
  readonly #cells = computed(() => {
    const m = new Map<string, BoardCard[]>(), g = this.groupBy();
    for (const c of this.shown()) { const k = cellKey(laneOf(c, g), c.status); m.set(k, [...(m.get(k) ?? []), c]); }
    return m;
  });
  protected readonly counts = computed(() => this.columns().map((col) => this.cards().filter((c) => c.status === col.key).length));
  protected readonly allCollapsed = computed(() => !!this.groupBy() && this.allLanes().every((v) => this.collapsed().includes(v)));
  protected readonly openCard = computed(() => this.cards().find((c) => c.id === this.open()));

  constructor() {
    // Focus a card after the view has updated (a moved card is a new element in another cell).
    afterRenderEffect(() => {
      const f = this.#focus(); if (!f) return;
      [...this.#host.nativeElement.querySelectorAll<HTMLElement>('.board-card')].find((el) => el.dataset['id'] === f.id)?.focus();
    });
  }

  #match(c: BoardCard): boolean {
    const term = this.#term(), epic = this.epicName();
    return !term || [c.id, c.title, c.epic && epic(c.epic), c.assignee, ...(c.labels ?? [])].some((v) => String(v ?? '').toLowerCase().includes(term));
  }
  #ids(lane: string, col: string): string[] { return (this.#cells().get(cellKey(lane, col)) ?? []).map((c) => c.id); }

  protected cell(lane: string, col: string): BoardCard[] { return this.#cells().get(cellKey(lane, col)) ?? []; }
  protected laneCount(v: string): number { const g = this.groupBy(); return this.shown().filter((c) => laneOf(c, g) === v).length; }
  protected isOpen(v: string): boolean { return !this.collapsed().includes(v); }
  protected isOver(lane: string, col: string): boolean { return this.over() === cellKey(lane, col); }
  protected overLimit(i: number): boolean { const l = this.columns()[i].limit; return !!l && this.counts()[i] > l; }
  protected tone(s: string): string { return `var(--${tone(s)})`; }
  protected toneFg(s: string): string { return `var(--${tone(s)}-fg)`; }
  protected initials(n: string): string { return n.split(' ').map((w) => w[0]).slice(0, 2).join(''); }
  protected prioIcon(p: string): IconName { return PRIO_ICON[p as Priority] ?? 'equal'; }
  protected prioText(p: string): string { return this.t('board.priorityOf', { p: this.t(`board.priority.${p}`) }); }

  protected laneLabel(v: string): string {
    const g = this.groupBy();
    if (!g) return this.t('board.allIssues');
    if (v) return g === 'priority' ? this.t(`board.priority.${v}`) : g === 'epic' ? this.epicName()(v) : v;
    return this.t(g === 'assignee' ? 'board.unassigned' : g === 'epic' ? 'board.noEpic' : 'board.noPriority');
  }
  protected colLabel(k: string): string { return this.columns().find((c) => c.key === k)?.label ?? k; }
  #where(list: BoardCard[], id: string): string {
    const g = this.groupBy(), c = list.find((x) => x.id === id)!, lane = laneOf(c, g);
    const inCell = list.filter((x) => laneOf(x, g) === lane && x.status === c.status && this.#match(x)).map((x) => x.id);
    return this.t('board.position', { col: this.colLabel(c.status), lane: g ? `, ${this.laneLabel(lane)}` : '', n: inCell.indexOf(id) + 1, total: inCell.length });
  }
  #doMove(m: BoardMove, msg: 'moved' | null): void {
    const next = moved(this.cards(), { ...m, groupBy: this.groupBy() });
    this.move.emit(m); this.#focus.set({ id: m.id });
    this.announce.set(msg ? this.t(`board.${msg}`, { id: m.id, where: this.#where(next, m.id) }) : this.#where(next, m.id));
  }
  #drop(c: BoardCard): void { this.grabbed.set(null); this.#snapshot = null; this.announce.set(this.t('board.dropped', { id: c.id, where: this.#where(this.cards(), c.id) })); }

  protected onKey(e: KeyboardEvent, c: BoardCard): void {
    const k = e.key, g = this.groupBy(), cols = this.columns(), openLanes = this.#openLanes();
    const lane = laneOf(c, g), ci = cols.findIndex((x) => x.key === c.status);
    const here = this.#ids(lane, c.status), idx = here.indexOf(c.id), li = openLanes.indexOf(lane);
    if (k === 'Tab' && this.grabbed()) { this.#drop(c); return; }
    if (!k.startsWith('Arrow') && k !== ' ' && k !== 'Enter' && k !== 'Escape') return;
    e.preventDefault();
    if (!this.grabbed()) {
      if (k === ' ') { this.grabbed.set(c.id); this.#snapshot = this.cards().map((x) => ({ ...x })); this.announce.set(this.t('board.pickedUp', { id: c.id, where: this.#where(this.cards(), c.id) })); }
      else if (k === 'Enter') this.open.set(c.id);
      else if (k === 'ArrowUp' || k === 'ArrowDown') { // previous / next card in this column, across open lanes
        const col = openLanes.flatMap((v) => this.#ids(v, c.status)), n = col[col.indexOf(c.id) + (k === 'ArrowUp' ? -1 : 1)];
        if (n) this.#focus.set({ id: n });
      } else { // nearest card in the next non-empty column of this lane
        const d = k === 'ArrowLeft' ? -1 : 1;
        for (let i = ci + d; i >= 0 && i < cols.length; i += d) { const o = this.#ids(lane, cols[i].key); if (o.length) { this.#focus.set({ id: o[Math.min(idx, o.length - 1)] }); break; } }
      }
      return;
    }
    if (k === ' ' || k === 'Enter') { this.#drop(c); return; }
    if (k === 'Escape') {
      const s = this.#snapshot; this.grabbed.set(null); this.#snapshot = null;
      if (s) { this.restore.emit(s); this.#focus.set({ id: c.id }); this.announce.set(this.t('board.cancelled', { where: this.#where(s, c.id) })); }
      return;
    }
    const others = (l: string, col: string) => this.#ids(l, col).filter((x) => x !== c.id);
    let m: BoardMove | null = null;
    if (k === 'ArrowLeft' && ci > 0) m = { id: c.id, status: cols[ci - 1].key, lane, beforeId: others(lane, cols[ci - 1].key)[idx] };
    if (k === 'ArrowRight' && ci < cols.length - 1) m = { id: c.id, status: cols[ci + 1].key, lane, beforeId: others(lane, cols[ci + 1].key)[idx] };
    if (k === 'ArrowUp') m = idx > 0 ? { id: c.id, status: c.status, lane, beforeId: here[idx - 1] } : li > 0 ? { id: c.id, status: c.status, lane: openLanes[li - 1] } : null;
    if (k === 'ArrowDown') m = idx < here.length - 1 ? { id: c.id, status: c.status, lane, beforeId: others(lane, c.status)[idx + 1] }
      : li >= 0 && li < openLanes.length - 1 ? { id: c.id, status: c.status, lane: openLanes[li + 1], beforeId: this.#ids(openLanes[li + 1], c.status)[0] } : null;
    if (m) this.#doMove(m, null);
  }

  protected onCardClick(c: BoardCard): void { if (!this.grabbed()) this.open.set(c.id); }
  protected onDragStart(e: DragEvent, c: BoardCard): void {
    e.dataTransfer?.setData('text/plain', c.id); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
    this.drag.set(c.id);
  }
  protected onDragEnd(): void { this.drag.set(null); this.over.set(null); }
  protected onDragOver(e: DragEvent, lane: string, col: string): void { if (!this.drag()) return; e.preventDefault(); this.over.set(cellKey(lane, col)); }
  protected onDrop(e: DragEvent, lane: string, col: string): void {
    const drag = this.drag(); if (!drag) return; e.preventDefault();
    const before = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.board-card')]
      .find((x) => x.dataset['id'] !== drag && e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2);
    this.#doMove({ id: drag, status: col, lane, beforeId: before?.dataset['id'] }, 'moved'); this.onDragEnd();
  }

  protected closeCard(): void { const c = this.openCard(); this.open.set(null); if (c) this.#focus.set({ id: c.id }); }
  protected moveFromDialog(c: BoardCard, status: string): void { this.open.set(null); this.#doMove({ id: c.id, status, lane: laneOf(c, this.groupBy()) }, 'moved'); }
  protected otherColumns(c: BoardCard): BoardColumn[] { return this.columns().filter((col) => col.key !== c.status); }

  protected onFilter(e: Event): void { this.filterChange.emit((e.target as HTMLInputElement).value); }
  protected onGroupBy(e: Event): void { this.groupByChange.emit((e.target as HTMLSelectElement).value as GroupBy); }
  protected toggleAll(): void { this.collapsedChange.emit(this.allCollapsed() ? [] : this.allLanes()); }
}
