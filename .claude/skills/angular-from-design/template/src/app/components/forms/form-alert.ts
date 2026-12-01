import { Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { commonText } from '../../i18n/i18n';

/** Shown on top of a form while it has (touched) invalid fields. */
@Component({ selector: 'ds-form-alert', imports: [Icon], templateUrl: './form-alert.html' })
export class FormAlert {
  readonly count = input.required<number>();
  protected readonly t = commonText();
}
