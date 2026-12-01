import { Component, input } from '@angular/core';

/** One of the site's own surfaces (.surface-N). */
@Component({ selector: 'ds-surface-swatch', templateUrl: './surface-swatch.html' })
export class SurfaceSwatch {
  readonly className = input.required<string>();
  readonly label = input.required<string>();
  readonly kind = input.required<string>();
  readonly bg = input.required<string>();
  readonly fg = input.required<string>();
}
