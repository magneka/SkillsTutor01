<script lang="ts">
  import type { Snippet } from 'svelte';

  /** Page wrapper in the design system's showcase style. */
  let { title, intro, children }: { title: string; intro?: string; children: Snippet } = $props();
</script>

<div class="container-xl page">
  <section class="ds-section">
    <h1>{title}</h1>
    {#if intro}<p class="lead page-intro">{intro}</p>{/if}
    {@render children()}
  </section>
</div>
