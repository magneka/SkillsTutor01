<script lang="ts">
  import type { Snippet } from 'svelte';

  /** A demo block (optional heading + framed area) in the design system's showcase style. */
  let { title, row, children }: { title?: string; row?: boolean; children: Snippet } = $props();
</script>

{#if title}<h3>{title}</h3>{/if}
<div class={['demo', row && 'demo-row', 'mb-5']} style="border-radius:var(--radius-lg)">{@render children()}</div>
