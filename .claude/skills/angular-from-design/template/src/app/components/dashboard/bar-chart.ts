import { Component, computed, input } from '@angular/core';

export interface BarSeries { name: string; color: string; values: number[] }

/** Grouped bar chart. Colours are CSS variables, e.g. "var(--primary)". */
@Component({ selector: 'ds-bar-chart', templateUrl: './bar-chart.html' })
export class BarChart {
  readonly labels = input.required<string[]>();
  readonly series = input.required<BarSeries[]>();
  readonly label = input.required<string>();
  protected readonly W = 560; protected readonly H = 220; protected readonly P = 28;
  protected readonly ticks = [0, 0.25, 0.5, 0.75, 1];
  protected readonly max = computed(() => Math.max(100, ...this.series().flatMap((s) => s.values)));
  protected readonly k = computed(() => (this.H - 30) / this.max());
  protected readonly bw = computed(() => (this.W - this.P) / this.labels().length);
  protected readonly gw = computed(() => (this.bw() - 8) / this.series().length);
  protected readonly round = Math.round;
}
