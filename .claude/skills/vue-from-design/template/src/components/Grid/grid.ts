export type Span = number | 'auto' | boolean;
export const BPS = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const;
export type Bp = (typeof BPS)[number];
export const OFFSETS = ['offset', 'offsetSm', 'offsetMd', 'offsetLg', 'offsetXl', 'offsetXxl'] as const;

export interface ColSpans {
  xs?: Span; sm?: Span; md?: Span; lg?: Span; xl?: Span; xxl?: Span;
  offset?: number; offsetSm?: number; offsetMd?: number; offsetLg?: number; offsetXl?: number; offsetXxl?: number;
}

/** Maps breakpoint props to Bootstrap classes. `false`/absent = not set (Vue casts absent boolean props to false). */
export function colClasses(p: ColSpans): string[] {
  const classes: string[] = [];
  for (const k of BPS) {
    const v = p[k];
    if (v === undefined || v === false || v === null) continue;
    const infix = k === 'xs' ? '' : `-${k}`;
    classes.push(v === true ? `col${infix}` : v === 'auto' ? `col${infix}-auto` : `col${infix}-${v}`);
  }
  for (const k of OFFSETS) {
    const v = p[k];
    if (v === undefined || v === null) continue;
    const bp = k.slice(6).toLowerCase();
    classes.push(`offset${bp ? '-' + bp : ''}-${v}`);
  }
  if (!classes.some((c) => c.startsWith('col'))) classes.unshift('col');
  return classes;
}
