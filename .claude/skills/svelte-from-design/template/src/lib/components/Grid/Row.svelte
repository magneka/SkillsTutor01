<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import './Grid.css';

  type Gutter = 0 | 1 | 2 | 3 | 4 | 5;
  let { g, gx, gy, class: className, children, ...rest }: { g?: Gutter; gx?: Gutter; gy?: Gutter; children?: Snippet } & HTMLAttributes<HTMLDivElement> = $props();
</script>

<div class={['row', g !== undefined && `g-${g}`, gx !== undefined && `gx-${gx}`, gy !== undefined && `gy-${gy}`, className]} {...rest}>{@render children?.()}</div>
