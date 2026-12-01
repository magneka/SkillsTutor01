<script lang="ts">
  import type { Snippet } from 'svelte';
  import './Buttons.css';

  let { label, children }: { label: string; children: Snippet } = $props();
</script>

<div class="btn-group" role="group" aria-label={label}>{@render children()}</div>
