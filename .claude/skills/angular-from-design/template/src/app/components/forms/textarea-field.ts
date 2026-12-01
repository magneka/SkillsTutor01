import { Component, model } from '@angular/core';
import { FieldBase } from './field-base';

/** <ds-textarea-field label="Message" [(value)]="text" /> */
@Component({ selector: 'ds-textarea-field', templateUrl: './textarea-field.html' })
export class TextAreaField extends FieldBase {
  readonly value = model('');
  protected onInput(e: Event): void { this.value.set((e.target as HTMLTextAreaElement).value); }
}
