<script lang="ts">
  import type { Snippet } from 'svelte';
  import './Panels.css';

  interface Props {
    variant?: 'primary' | 'secondary' | 'accent' | 'soft' | 'outline' | 'gradient';
    size?: 'sm' | 'md';
    /** Full page width (the hero). */
    full?: boolean;
    surface?: number;
    title: string;
    eyebrow?: string;
    children?: Snippet;
    actions?: Snippet;
    class?: string;
  }
  let { variant = 'primary', size = 'md', full, surface, title, eyebrow, children, actions, class: className }: Props = $props();
</script>

{#snippet body()}
  {#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
  {#if full}<h1>{title}</h1>{:else}<h2>{title}</h2>{/if}
  {#if children}<p>{@render children()}</p>{/if}
  {#if actions}<div class="demo-row mt-4">{@render actions()}</div>{/if}
{/snippet}

<section class={['jumbotron', variant !== 'primary' && `jumbotron-${variant}`, size === 'sm' && 'jumbotron-sm', full && 'jumbotron-full', surface && `surface-${surface}`, className]}>
  {#if full}<div class="container-xl">{@render body()}</div>{:else}{@render body()}{/if}
</section>
