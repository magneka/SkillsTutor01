import { Component, input } from '@angular/core';

/** Labelled progress bar (0–100). */
@Component({ selector: 'ds-progress-bar', templateUrl: './progress-bar.html' })
export class ProgressBar {
  readonly value = input.required<number>();
  readonly label = input.required<string>();
  readonly color = input<string>();
}
