import { Component, inject } from '@angular/core';
import { Icon } from '../icon/icon';
import { UiStore } from '../../store/ui.store';
import { commonText } from '../../i18n/i18n';

/** Toast stack in the design system's own .toast styles. Show one with inject(UiStore).success('…'). */
@Component({ selector: 'ds-toaster', imports: [Icon], templateUrl: './toaster.html' })
export class Toaster {
  protected readonly ui = inject(UiStore);
  protected readonly t = commonText();
}
