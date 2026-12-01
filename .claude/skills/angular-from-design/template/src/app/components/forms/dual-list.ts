import { Component, computed, input, model, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Button } from '../buttons/button';
import { commonText } from '../../i18n/i18n';
import { flag, uniqueId } from '../util';

export interface DualListOption {
  value: string;
  label: string;
  /** Can't be picked (stays in the available list). */
  disabled?: boolean;
  /** Can't be moved: a chosen locked item always stays chosen. */
  locked?: boolean;
}
export type Side = 'a' | 'b';
const other = (k: Side): Side => (k === 'a' ? 'b' : 'a');
interface Action { act: string; icon: 'chevron' | 'chevrons'; text: string; run: () => void; off: boolean }

/**
 * Dual list selector (accumulator): pick items from an "available" list into a "chosen" list. [(value)] = the chosen values, in order.
 * Click toggles, Shift+click selects a range, double-click or Enter moves, Space toggles, Shift+arrows extend,
 * Ctrl/Cmd+A selects all, Delete removes, and items can be dragged between the lists.
 */
@Component({ selector: 'ds-dual-list', imports: [Button, NgTemplateOutlet], templateUrl: './dual-list.html' })
export class DualList {
  readonly label = input.required<string>();
  readonly options = input.required<DualListOption[]>();
  readonly value = model<string[]>([]);
  /** Headings of the two lists. Defaults to the translated "Available" / "Selected". */
  readonly labels = input<[string, string]>();
  /** Adds up/down buttons: the order of `value` is the user's order. */
  readonly ordered = input(false, { transform: flag });
  readonly help = input<string>();
  readonly error = input<string>();
  readonly required = input(false, { transform: flag });
  readonly disabled = input(false, { transform: flag });
  /** Focus left the control (marks the field as touched). */
  readonly blurred = output<void>();

  protected readonly t = commonText();
  protected readonly uid = uniqueId('dl');
  protected readonly labelId = `${this.uid}-l`;
  protected readonly filter = signal<Record<Side, string>>({ a: '', b: '' });
  protected readonly hl = signal<Record<Side, string[]>>({ a: [], b: [] });
  protected readonly active = signal<Record<Side, string | null>>({ a: null, b: null });
  protected readonly announce = signal('');

  protected readonly names = computed<Record<Side, string>>(() => ({ a: this.labels()?.[0] ?? this.t('dualList.available'), b: this.labels()?.[1] ?? this.t('dualList.selected') }));
  readonly #byValue = computed(() => new Map(this.options().map((o) => [o.value, o])));
  protected readonly items = computed<Record<Side, DualListOption[]>>(() => ({
    a: this.options().filter((o) => !this.value().includes(o.value)),
    b: this.value().map((v) => this.#byValue().get(v)).filter((o): o is DualListOption => !!o),
  }));
  protected readonly vis = computed<Record<Side, DualListOption[]>>(() => {
    const f = this.filter(), items = this.items();
    const pick = (k: Side) => items[k].filter((o) => o.label.toLowerCase().includes(f[k].trim().toLowerCase()));
    return { a: pick('a'), b: pick('b') };
  });
  protected readonly describedByIds = computed(() => [this.help() && !this.error() && `${this.uid}-h`, this.error() && `${this.uid}-e`].filter(Boolean).join(' ') || null);
  protected readonly actions = computed<Action[]>(() => {
    const hlB = this.hl().b.some((v) => this.value().includes(v));
    const list: Action[] = [
      { act: 'add', icon: 'chevron', text: this.t('dualList.add'), run: () => this.move('a'), off: !this.visHl('a').length },
      { act: 'addAll', icon: 'chevrons', text: this.t('dualList.addAll'), run: () => this.move('a', true), off: !this.movable('a') },
      { act: 'remove', icon: 'chevron', text: this.t('dualList.remove'), run: () => this.move('b'), off: !this.visHl('b').some((v) => !this.fixed(v)) },
      { act: 'removeAll', icon: 'chevrons', text: this.t('dualList.removeAll'), run: () => this.move('b', true), off: !this.movable('b') },
    ];
    if (this.ordered()) list.push({ act: 'up', icon: 'chevron', text: this.t('dualList.up'), run: () => this.reorder(-1), off: !hlB },
      { act: 'down', icon: 'chevron', text: this.t('dualList.down'), run: () => this.reorder(1), off: !hlB });
    return list;
  });

  protected fixed(v: string): boolean { const o = this.#byValue().get(v); return !!(o?.disabled || o?.locked); }
  protected optId(v: string): string { return `${this.uid}-o${this.options().findIndex((o) => o.value === v)}`; }
  protected visHl(k: Side): string[] { const vis = this.vis()[k]; return this.hl()[k].filter((v) => vis.some((o) => o.value === v)); }
  protected movable(k: Side): boolean { return this.vis()[k].some((o) => !this.fixed(o.value)); }
  protected activeOf(k: Side): string | null { const a = this.active()[k]; return a && this.vis()[k].some((o) => o.value === a) ? a : null; }
  protected count(k: Side): string { const v = this.vis()[k].length, all = this.items()[k].length; return v === all ? String(all) : `${v} / ${all}`; }
  protected nameOf(k: Side): string { return this.names()[k]; }
  protected filterOf(k: Side): string { return this.filter()[k]; }
  protected visOf(k: Side): DualListOption[] { return this.vis()[k]; }
  protected isHl(k: Side, v: string): boolean { return this.hl()[k].includes(v); }

  #setHl(k: Side, list: string[]): void { this.hl.update((h) => ({ ...h, [k]: list })); }
  #setActive(k: Side, v: string | null): void { this.active.update((a) => ({ ...a, [k]: v })); }
  protected setFilter(k: Side, e: Event): void { const v = (e.target as HTMLInputElement).value; this.filter.update((f) => ({ ...f, [k]: v })); }

  move(k: Side, all = false, only?: string[]): void {
    const chosenHl = only ?? this.visHl(k);
    const pick = this.vis()[k].filter((o) => !this.fixed(o.value) && (all || chosenHl.includes(o.value))).map((o) => o.value);
    if (!pick.length) return;
    const to = other(k);
    this.value.set(k === 'a' ? [...this.value(), ...pick] : this.value().filter((v) => !pick.includes(v)));
    this.hl.set({ [k]: [], [to]: pick } as Record<Side, string[]>);
    this.active.set({ [k]: null, [to]: pick[0] } as Record<Side, string | null>);
    this.filter.update((f) => ({ ...f, [to]: '' }));
    this.announce.set(this.t('dualList.moved', { count: pick.length, list: this.names()[to] }));
  }
  reorder(d: -1 | 1): void {
    const value = this.value(), arr = [...value], sel = this.hl().b.filter((v) => value.includes(v));
    const idx = arr.map((v, i) => (sel.includes(v) ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return;
    (d < 0 ? idx : idx.reverse()).forEach((i) => { const j = i + d; if (j >= 0 && j < arr.length && !sel.includes(arr[j])) [arr[i], arr[j]] = [arr[j], arr[i]]; });
    this.value.set(arr);
    this.announce.set(this.t(d < 0 ? 'dualList.movedUp' : 'dualList.movedDown'));
  }
  #toggle(k: Side, v: string): void { const h = this.hl()[k]; this.#setHl(k, h.includes(v) ? h.filter((x) => x !== v) : [...h, v]); }

  protected onItemClick(k: Side, v: string, e: MouseEvent): void {
    if (this.disabled()) return;
    const a = this.active()[k];
    if (e.shiftKey && a) {
      const list = this.vis()[k].map((o) => o.value), [x, y] = [list.indexOf(a), list.indexOf(v)].sort((p, q) => p - q);
      this.#setHl(k, [...new Set([...this.hl()[k], ...list.slice(x, y + 1)])]);
    } else this.#toggle(k, v);
    this.#setActive(k, v);
  }
  protected onDblClick(k: Side, v: string): void { if (!this.disabled()) this.move(k, false, [v]); }
  protected onFocus(k: Side): void { const vis = this.vis()[k]; if (!this.active()[k] && vis.length) this.#setActive(k, vis[0].value); }
  protected onKey(k: Side, e: KeyboardEvent): void {
    const list = this.vis()[k].map((o) => o.value);
    if (!list.length || this.disabled()) return;
    const cur = this.active()[k], i = cur ? list.indexOf(cur) : -1;
    const go = (n: number) => {
      const v = list[Math.max(0, Math.min(list.length - 1, n))];
      this.#setActive(k, v);
      if (e.shiftKey && !this.hl()[k].includes(v)) this.#setHl(k, [...this.hl()[k], v]);
      document.getElementById(this.optId(v))?.scrollIntoView?.({ block: 'nearest' });
    };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(list.length - 1);
    else if (e.key === ' ' && cur) this.#toggle(k, cur);
    else if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey)) this.#setHl(k, list);
    else if (e.key === 'Enter' || (k === 'b' && (e.key === 'Delete' || e.key === 'Backspace'))) {
      const sel = this.visHl(k);
      this.move(k, false, sel.length ? sel : cur ? [cur] : []);
    } else return;
    e.preventDefault();
  }
  protected onDragStart(k: Side, v: string, e: DragEvent): void {
    const sel = this.hl()[k].includes(v) ? this.visHl(k) : [v];
    e.dataTransfer?.setData('text/plain', `${this.uid}|${k}|${JSON.stringify(sel)}`);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  }
  protected onDragOver(e: DragEvent): void { if (!this.disabled()) { e.preventDefault(); (e.currentTarget as HTMLElement).classList.add('dl-over'); } }
  protected onDragLeave(e: DragEvent): void { (e.currentTarget as HTMLElement).classList.remove('dl-over'); }
  protected onDrop(k: Side, e: DragEvent): void {
    e.preventDefault(); (e.currentTarget as HTMLElement).classList.remove('dl-over');
    const src = e.dataTransfer?.getData('text/plain') ?? '';
    if (src.startsWith(`${this.uid}|${other(k)}|`)) this.move(other(k), false, JSON.parse(src.split('|').slice(2).join('|')) as string[]);
  }
  protected onFocusOut(e: FocusEvent): void {
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) this.blurred.emit();
  }
}
