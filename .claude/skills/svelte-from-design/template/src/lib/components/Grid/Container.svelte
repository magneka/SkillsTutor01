<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import './Grid.css';

  let { fluid, class: className, children, ...rest }: { fluid?: boolean; children?: Snippet } & HTMLAttributes<HTMLDivElement> = $props();
</script>

<div class={[fluid ? 'container-fluid' : 'container-xl', className]} {...rest}>{@render children?.()}</div>
