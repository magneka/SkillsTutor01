import { Component, computed, input } from '@angular/core';
import { config } from '../../theme/config';
import { flag } from '../util';

/** The brand logo from public/ (copied there from the design system), or the brand name as a wordmark. */
@Component({ selector: 'ds-logo', templateUrl: './logo.html' })
export class Logo {
  readonly footer = input(false, { transform: flag });
  protected readonly name = config.brand.name;
  protected readonly file = computed(() => (this.footer() ? config.brand.logoFooter || config.brand.logo : config.brand.logo));
}
