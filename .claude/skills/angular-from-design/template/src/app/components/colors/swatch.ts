import { Component, afterNextRender, input, signal } from '@angular/core';

/** Live swatch of a token (reads the current CSS variable, so config edits show up). */
@Component({ selector: 'ds-swatch', templateUrl: './swatch.html' })
export class Swatch {
  readonly token = input.required<string>();
  readonly label = input.required<string>();
  protected readonly value = signal('');
  constructor() {
    afterNextRender(() => this.value.set(getComputedStyle(document.documentElement).getPropertyValue(`--${this.token()}`).trim().toUpperCase()));
  }
}
