import { Component, computed, input } from '@angular/core';
import { uniqueId } from '../util';

/** Area/line chart of a series of values. */
@Component({ selector: 'ds-line-chart', templateUrl: './line-chart.html' })
export class LineChart {
  readonly values = input.required<number[]>();
  readonly color = input('var(--extra1)');
  readonly label = input.required<string>();
  protected readonly W = 360; protected readonly H = 180;
  protected readonly gid = uniqueId('lc-fill-');
  protected readonly pts = computed(() => {
    const v = this.values(), max = Math.max(...v) * 1.1;
    return v.map((x, i) => [i * (this.W / (v.length - 1)), this.H - 10 - (x / max) * (this.H - 20)]);
  });
  protected readonly path = computed(() => this.pts().map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' '));
}
