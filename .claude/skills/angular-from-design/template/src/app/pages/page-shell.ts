import { Component, input } from '@angular/core';
import { flag } from '../components/util';

/** Page wrapper in the design system's showcase style. */
@Component({
  selector: 'ds-page-shell',
  template: `<div class="container-xl page"><section class="ds-section">
    <h1>{{ heading() }}</h1>
    @if (intro()) {<p class="lead page-intro">{{ intro() }}</p>}
    <ng-content />
  </section></div>`,
})
export class PageShell {
  readonly heading = input.required<string>();
  readonly intro = input<string>();
}

/** A demo block (optional heading + framed area) in the design system's showcase style. */
@Component({
  selector: 'ds-demo',
  template: `@if (heading()) {<h3>{{ heading() }}</h3>}
  <div class="demo mb-5" [class.demo-row]="row()" style="border-radius:var(--radius-lg)"><ng-content /></div>`,
})
export class Demo {
  readonly heading = input<string>();
  readonly row = input(false, { transform: flag });
}
