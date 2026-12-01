import { Component, input, model } from '@angular/core';
import { FieldBase } from './field-base';
import { flag } from '../util';

export interface SelectOption { value: string; label: string }

/** <ds-select-field label="Country" [options]="opts" placeholder="Choose" [(value)]="country" /> — `multiple` makes the value a string[]. */
@Component({ selector: 'ds-select-field', templateUrl: './select-field.html' })
export class SelectField extends FieldBase {
  readonly value = model<string | string[]>('');
  readonly options = input.required<SelectOption[]>();
  readonly placeholder = input<string>();
  readonly multiple = input(false, { transform: flag });

  protected isSel(v: string): boolean { const cur = this.value(); return Array.isArray(cur) ? cur.includes(v) : cur === v; }
  protected onChange(e: Event): void {
    const s = e.target as HTMLSelectElement;
    this.value.set(this.multiple() ? [...s.selectedOptions].map((o) => o.value) : s.value);
  }
}
