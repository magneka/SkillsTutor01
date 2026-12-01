import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { asTemplate, cx, uniqueId, type Content } from '../util';

export interface TabItem { id: string; label: string; content?: Content; disabled?: boolean }

/** WAI-ARIA tabs: arrow keys, Home/End, disabled tabs are skipped. Content is text or an <ng-template>. */
@Component({ selector: 'ds-tabs', imports: [NgTemplateOutlet], templateUrl: './tabs.html' })
export class Tabs {
  readonly items = input.required<TabItem[]>();
  readonly label = input.required<string>();
  readonly variant = input<'underline' | 'bordered' | 'pills' | 'filled'>('underline');
  /** Colour accent: primary-bordered or accent pills. */
  readonly color = input<'default' | 'primary' | 'accent'>('default');
  readonly defaultTab = input<string>();
  readonly changed = output<string>();

  protected readonly uid = uniqueId('tabs');
  readonly #el = inject(ElementRef<HTMLElement>);
  readonly #picked = signal<string | null>(null);
  protected readonly asTemplate = asTemplate;
  protected readonly active = computed(() => this.#picked() ?? this.defaultTab() ?? this.items().find((i) => !i.disabled)?.id);
  protected readonly classes = computed(() => cx('tabs', this.variant() !== 'underline' && `tabs-${this.variant()}`, this.color() !== 'default' && `tabs-${this.color()}`));

  protected select(id: string): void {
    this.#picked.set(id);
    this.changed.emit(id);
    (this.#el.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${this.uid}-t-${id}`)?.focus();
  }
  protected onKey(e: KeyboardEvent): void {
    const enabled = this.items().filter((i) => !i.disabled);
    const i = enabled.findIndex((x) => x.id === this.active());
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (step) { e.preventDefault(); this.select(enabled[(i + step + enabled.length) % enabled.length].id); }
    else if (e.key === 'Home') { e.preventDefault(); this.select(enabled[0].id); }
    else if (e.key === 'End') { e.preventDefault(); this.select(enabled[enabled.length - 1].id); }
  }
}
