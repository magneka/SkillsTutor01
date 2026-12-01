import { Component, computed, input } from '@angular/core';
import { cx } from '../util';

/** <ds-spinner size="lg" color="accent" label="Loading" /> or variant="dots". */
@Component({
  selector: 'ds-spinner',
  template: `@if (variant() === 'dots') {<i></i><i></i><i></i>}`,
  host: { '[class]': 'classes()', role: 'status', '[attr.aria-label]': 'label()' },
})
export class Spinner {
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly color = input<'primary' | 'accent' | 'secondary'>('primary');
  readonly variant = input<'ring' | 'dots'>('ring');
  readonly label = input('Loading');
  protected readonly classes = computed(() => this.variant() === 'dots' ? 'dots'
    : cx('spinner', this.size() !== 'md' && `spinner-${this.size()}`, this.color() !== 'primary' && `spinner-${this.color()}`));
}
