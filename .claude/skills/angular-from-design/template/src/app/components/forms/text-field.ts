import { Component, input, model } from '@angular/core';
import { FieldBase } from './field-base';

/** <ds-text-field label="Name" required [(value)]="name" [error]="err('name')" /> */
@Component({ selector: 'ds-text-field', templateUrl: './text-field.html' })
export class TextField extends FieldBase {
  readonly value = model('');
  readonly type = input<'text' | 'email' | 'password' | 'tel' | 'number' | 'date' | 'url' | 'search'>('text');
  readonly placeholder = input<string>();
  readonly autocomplete = input<string>();
  readonly min = input<number | string>();
  readonly max = input<number | string>();

  protected onInput(e: Event): void { this.value.set((e.target as HTMLInputElement).value); }
}
