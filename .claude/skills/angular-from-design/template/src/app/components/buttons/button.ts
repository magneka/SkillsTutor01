import { Component, ElementRef, computed, inject, input } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icons';
import { cx, flag } from '../util';

export type Variant = 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

/**
 * <button ds-button variant="accent" icon="plus">New</button> — also on <a>.
 * Native attributes (disabled, aria-label, (click)) go straight on the element.
 */
@Component({
  selector: 'button[ds-button], a[ds-button]',
  imports: [Icon],
  templateUrl: './button.html',
  host: {
    '[class]': 'classes()',
    '[attr.type]': 'isAnchor ? null : type()',
    '[attr.data-tip]': 'tooltip() ?? null',
    '[attr.aria-busy]': "loading() ? 'true' : null",
  },
})
export class Button {
  readonly variant = input<Variant>('primary');
  readonly appearance = input<'solid' | 'outline' | 'ghost' | 'link'>('solid');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly icon = input<IconName>();
  readonly iconRight = input<IconName>();
  /** Icon-only button: give it an aria-label. */
  readonly iconOnly = input(false, { transform: flag });
  readonly loading = input(false, { transform: flag });
  readonly block = input(false, { transform: flag });
  /** Hover message (tooltip). */
  readonly tooltip = input<string>();

  protected readonly isAnchor = inject(ElementRef).nativeElement.tagName === 'A';
  protected readonly classes = computed(() => cx('btn', this.variant() !== 'primary' && `btn-${this.variant()}`, this.appearance() !== 'solid' && `btn-${this.appearance()}`,
    this.size() !== 'md' && `btn-${this.size()}`, this.iconOnly() && 'btn-icon', this.block() && 'btn-block', this.loading() && 'is-loading'));
}
