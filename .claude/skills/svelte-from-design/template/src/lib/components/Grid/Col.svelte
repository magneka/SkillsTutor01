<script module lang="ts">
  export type Span = number | 'auto' | true;
  export type Bp = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  export const BPS: Bp[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
  /** Breakpoint spans, e.g. { xs: 12, md: 6 } (handy for spreading from data). */
  export type Spans = Partial<Record<Bp, Span>>;
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import './Grid.css';

  type Offsets = Partial<Record<'offset' | 'offsetSm' | 'offsetMd' | 'offsetLg' | 'offsetXl' | 'offsetXxl', number>>;
  /** Bootstrap-compatible column: <Col xs={12} md={6} lg={4} offsetMd={3}>. `true` = auto-width equal column (.col). */
  type Props = Spans & Offsets & { children?: Snippet } & Omit<HTMLAttributes<HTMLDivElement>, 'offset'>;
  let { xs, sm, md, lg, xl, xxl, offset, offsetSm, offsetMd, offsetLg, offsetXl, offsetXxl, class: className, children, ...rest }: Props = $props();

  const classes = $derived.by(() => {
    const out: string[] = [];
    const spans: Spans = { xs, sm, md, lg, xl, xxl };
    for (const bp of BPS) {
      const v = spans[bp]; if (v === undefined) continue;
      const infix = bp === 'xs' ? '' : `-${bp}`;
      out.push(v === true ? `col${infix}` : v === 'auto' ? `col${infix}-auto` : `col${infix}-${v}`);
    }
    const offs: [string, number | undefined][] = [['', offset], ['sm', offsetSm], ['md', offsetMd], ['lg', offsetLg], ['xl', offsetXl], ['xxl', offsetXxl]];
    for (const [bp, v] of offs) if (v !== undefined) out.push(`offset${bp ? '-' + bp : ''}-${v}`);
    if (!out.some((c) => c.startsWith('col'))) out.unshift('col');
    return out;
  });
</script>

<div class={[...classes, className]} {...rest}>{@render children?.()}</div>
