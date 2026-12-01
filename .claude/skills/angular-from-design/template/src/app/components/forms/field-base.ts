import { Directive, computed, input } from '@angular/core';
import { flag, uniqueId } from '../util';

/** Inputs shared by every labelled field: label above, help text below, error message (role=alert), required star, disabled look. */
@Directive()
export abstract class FieldBase {
  readonly label = input.required<string>();
  readonly help = input<string>();
  readonly error = input<string>();
  readonly required = input(false, { transform: flag });
  readonly disabled = input(false, { transform: flag });
  /** id of the control (default: generated). */
  readonly inputId = input<string>();
  readonly #auto = uniqueId('f');
  protected readonly fid = computed(() => this.inputId() ?? this.#auto);
  protected readonly describedBy = computed(() => [this.help() && `${this.fid()}-h`, this.error() && `${this.fid()}-e`].filter(Boolean).join(' ') || null);
}
