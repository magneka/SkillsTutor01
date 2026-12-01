import { Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icons';

export interface Kpi { label: string; value: string; delta?: string; trend?: 'up' | 'down'; icon?: IconName }

/** Key figure with label, optional icon and an up/down delta. */
@Component({ selector: 'ds-kpi-card', imports: [Icon], templateUrl: './kpi-card.html' })
export class KpiCard {
  readonly kpi = input.required<Kpi>();
}
