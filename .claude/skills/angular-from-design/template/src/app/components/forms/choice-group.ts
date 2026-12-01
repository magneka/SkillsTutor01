import { Component, input, model } from '@angular/core';
import { flag, uniqueId } from '../util';

export interface ChoiceOption { value: string; label: string; disabled?: boolean }

/** Radio buttons, checkboxes or switches in a fieldset. radio: value is the chosen value; checkbox/switch: the checked values. */
@Component({ selector: 'ds-choice-group', templateUrl: './choice-group.html' })
export class ChoiceGroup {
  readonly type = input.required<'radio' | 'checkbox' | 'switch'>();
  readonly legend = input.required<string>();
  readonly options = input.required<ChoiceOption[]>();
  readonly value = model<string | string[]>('');
  readonly help = input<string>();
  readonly error = input<string>();
  readonly required = input(false, { transform: flag });
  readonly disabled = input(false, { transform: flag });
  protected readonly name = uniqueId('cg');

  protected checked(v: string): boolean { const cur = this.value(); return Array.isArray(cur) ? cur.includes(v) : cur === v; }
  protected toggle(v: string): void {
    if (this.type() === 'radio') { this.value.set(v); return; }
    const cur = this.value(), arr = Array.isArray(cur) ? cur : [];
    this.value.set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  }
}
