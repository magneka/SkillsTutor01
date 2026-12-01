import { Component, computed, input } from '@angular/core';

export interface DonutPart { name: string; value: number; color: string }

/** Donut chart with a centre figure. */
@Component({ selector: 'ds-donut-chart', templateUrl: './donut-chart.html' })
export class DonutChart {
  readonly parts = input.required<DonutPart[]>();
  readonly center = input.required<string>();
  readonly sub = input.required<string>();
  readonly label = input.required<string>();
  protected readonly r = 60;
  protected readonly C = 2 * Math.PI * 60;
  protected readonly arcs = computed(() => {
    const parts = this.parts(), total = parts.reduce((a, p) => a + p.value, 0);
    let off = 0;
    return parts.map((p) => { const len = (this.C * p.value) / total, a = { ...p, len, off }; off += len; return a; });
  });
}
