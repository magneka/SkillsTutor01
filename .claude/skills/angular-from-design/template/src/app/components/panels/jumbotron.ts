import { Component, TemplateRef, computed, input, numberAttribute } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { cx, flag } from '../util';

/** <section ds-jumbotron variant="soft" heading="Title" text="Lead text" [actions]="buttonsTpl"></section>. `full` = full-width hero. */
@Component({
  selector: 'section[ds-jumbotron]',
  imports: [NgTemplateOutlet],
  templateUrl: './jumbotron.html',
  host: { '[class]': 'classes()' },
})
export class Jumbotron {
  readonly variant = input<'primary' | 'secondary' | 'accent' | 'soft' | 'outline' | 'gradient'>('primary');
  readonly size = input<'sm' | 'md'>('md');
  readonly full = input(false, { transform: flag });
  readonly surface = input(undefined, { transform: (v: unknown) => (v == null || v === '' ? undefined : numberAttribute(v)) });
  readonly heading = input.required<string>();
  readonly eyebrow = input<string>();
  readonly text = input<string>();
  readonly actions = input<TemplateRef<unknown>>();
  protected readonly classes = computed(() => cx('jumbotron', this.variant() !== 'primary' && `jumbotron-${this.variant()}`, this.size() === 'sm' && 'jumbotron-sm',
    this.full() && 'jumbotron-full', !!this.surface() && `surface-${this.surface()}`));
}
