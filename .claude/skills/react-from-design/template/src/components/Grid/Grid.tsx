import type { ReactNode, HTMLAttributes } from 'react';
import './Grid.css';

type Span = number | 'auto' | true;
type Bp = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
const BPS: Bp[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
type Gutter = 0 | 1 | 2 | 3 | 4 | 5;

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export function Container({ fluid, className, children, ...rest }: { fluid?: boolean; children?: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return <div className={cx(fluid ? 'container-fluid' : 'container-xl', className)} {...rest}>{children}</div>;
}

export interface RowProps extends HTMLAttributes<HTMLDivElement> { g?: Gutter; gx?: Gutter; gy?: Gutter; children?: ReactNode }
export function Row({ g, gx, gy, className, children, ...rest }: RowProps) {
  return <div className={cx('row', g !== undefined && `g-${g}`, gx !== undefined && `gx-${gx}`, gy !== undefined && `gy-${gy}`, className)} {...rest}>{children}</div>;
}

/** Bootstrap-compatible column: <Col xs={12} md={6} lg={4} offsetMd={3}>. `true` = auto-width equal column (.col). */
export type ColProps = Partial<Record<Bp, Span>> & Partial<Record<'offset' | 'offsetSm' | 'offsetMd' | 'offsetLg' | 'offsetXl' | 'offsetXxl', number>> & HTMLAttributes<HTMLDivElement> & { children?: ReactNode };
export function Col(props: ColProps) {
  const { className, children, ...rest } = props;
  const classes: string[] = [];
  const pass: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) {
    if ((BPS as string[]).includes(k)) {
      const infix = k === 'xs' ? '' : `-${k}`;
      classes.push(v === true ? `col${infix}` : v === 'auto' ? `col${infix}-auto` : `col${infix}-${v}`);
    } else if (k.startsWith('offset')) {
      const bp = k.slice(6).toLowerCase();
      classes.push(`offset${bp ? '-' + bp : ''}-${v}`);
    } else pass[k] = v;
  }
  if (!classes.length) classes.push('col');
  return <div className={cx(...classes, className)} {...(pass as HTMLAttributes<HTMLDivElement>)}>{children}</div>;
}
