<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';
  import { href as withBase, navigate, router } from './router.svelte';

  /** Router link. Like NavLink: gets aria-current="page" when its page is open (set `current={false}` to turn that off). */
  let { to, current = true, children, ...rest }: { to: string; current?: boolean; children?: Snippet } & Omit<HTMLAnchorAttributes, 'href'> = $props();

  const onclick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
</script>

<a href={withBase(to)} aria-current={current && router.isActive(to) ? 'page' : undefined} {onclick} {...rest}>{@render children?.()}</a>
