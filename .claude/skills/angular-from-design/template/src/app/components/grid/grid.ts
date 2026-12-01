import { Component, computed, input, numberAttribute } from '@angular/core';
import { cx, flag } from '../util';

export type Span = number | 'auto' | true;
export type Bp = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export const BPS: Bp[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
/** Breakpoint spans, e.g. { xs: 12, md: 6 } (handy for data-driven layouts). */
export type Spans = Partial<Record<Bp, Span>>;

type Gutter = 0 | 1 | 2 | 3 | 4 | 5;
const gutter = (v: unknown): Gutter | undefined => (v === undefined || v === null || v === '' ? undefined : (Number(v) as Gutter));
const span = (v: unknown): Span | undefined => (v === undefined || v === null ? undefined : v === '' || v === true || v === 'true' ? true : v === 'auto' ? 'auto' : Number(v));
const offset = (v: unknown): number | undefined => (v === undefined || v === null || v === '' ? undefined : numberAttribute(v));

/** <div ds-container> (fixed width, like the design system's .container-xl) or <div ds-container fluid>. */
@Component({ selector: 'div[ds-container]', template: '<ng-content />', host: { '[class]': "fluid() ? 'container-fluid' : 'container-xl'" } })
export class Container {
  readonly fluid = input(false, { transform: flag });
}

/** <div ds-row g="4"> — Bootstrap-compatible row with gutters. */
@Component({ selector: 'div[ds-row]', template: '<ng-content />', host: { '[class]': 'classes()' } })
export class Row {
  readonly g = input(undefined, { transform: gutter });
  readonly gx = input(undefined, { transform: gutter });
  readonly gy = input(undefined, { transform: gutter });
  protected readonly classes = computed(() => cx('row', this.g() !== undefined && `g-${this.g()}`, this.gx() !== undefined && `gx-${this.gx()}`, this.gy() !== undefined && `gy-${this.gy()}`));
}

/** Column: <div ds-col xs="12" md="6" lg="4" offsetMd="3">. `xs` with no value = auto-width equal column (.col). Or pass [spans]="{ xs: 12, md: 6 }". */
@Component({ selector: 'div[ds-col]', template: '<ng-content />', host: { '[class]': 'classes()' } })
export class Col {
  readonly xs = input(undefined, { transform: span });
  readonly sm = input(undefined, { transform: span });
  readonly md = input(undefined, { transform: span });
  readonly lg = input(undefined, { transform: span });
  readonly xl = input(undefined, { transform: span });
  readonly xxl = input(undefined, { transform: span });
  readonly spans = input<Spans>({});
  readonly offset = input(undefined, { transform: offset });
  readonly offsetSm = input(undefined, { transform: offset });
  readonly offsetMd = input(undefined, { transform: offset });
  readonly offsetLg = input(undefined, { transform: offset });
  readonly offsetXl = input(undefined, { transform: offset });
  readonly offsetXxl = input(undefined, { transform: offset });

  protected readonly classes = computed(() => {
    const out: string[] = [];
    const all: Spans = { ...this.spans(), ...Object.fromEntries(BPS.map((bp) => [bp, this[bp]()]).filter(([, v]) => v !== undefined)) };
    for (const bp of BPS) {
      const v = all[bp]; if (v === undefined) continue;
      const infix = bp === 'xs' ? '' : `-${bp}`;
      out.push(v === true ? `col${infix}` : v === 'auto' ? `col${infix}-auto` : `col${infix}-${v}`);
    }
    const offs: [string, number | undefined][] = [['', this.offset()], ['sm', this.offsetSm()], ['md', this.offsetMd()], ['lg', this.offsetLg()], ['xl', this.offsetXl()], ['xxl', this.offsetXxl()]];
    for (const [bp, v] of offs) if (v !== undefined) out.push(`offset${bp ? '-' + bp : ''}-${v}`);
    if (!out.some((c) => c.startsWith('col'))) out.unshift('col');
    return out.join(' ');
  });
}

export const GRID = [Container, Row, Col] as const;
