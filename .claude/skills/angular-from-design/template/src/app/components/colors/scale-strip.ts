import { Component, input } from '@angular/core';
import { STEPS } from '../../theme/color';

/** The 50–900 scale of a brand colour. */
@Component({ selector: 'ds-scale-strip', templateUrl: './scale-strip.html' })
export class ScaleStrip {
  readonly name = input.required<string>();
  protected readonly steps = STEPS;
}
