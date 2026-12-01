import { Component, computed, input } from '@angular/core';
import { flag } from '../util';

const NAMES: Record<number, string> = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };

/** Shows a font in every available weight, with italics. */
@Component({ selector: 'ds-font-specimen', templateUrl: './font-specimen.html' })
export class FontSpecimen {
  readonly family = input.required<string>();
  readonly role = input.required<string>();
  readonly weights = input<number[]>([400, 700]);
  readonly italic = input(true, { transform: flag });
  readonly sample = input('The quick brown fox jumps over the lazy dog');
  protected readonly ff = computed(() => `'${this.family()}'`);
  protected readonly names = NAMES;
}
