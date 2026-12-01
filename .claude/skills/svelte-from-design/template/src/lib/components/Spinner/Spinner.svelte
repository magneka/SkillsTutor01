<script lang="ts">
  import './Spinner.css';

  let { size = 'md', color = 'primary', variant = 'ring', label = 'Loading' }: { size?: 'sm' | 'md' | 'lg'; color?: 'primary' | 'accent' | 'secondary'; variant?: 'ring' | 'dots'; label?: string } = $props();
</script>

{#if variant === 'dots'}
  <span class="dots" role="status" aria-label={label}><i></i><i></i><i></i></span>
{:else}
  <span class={['spinner', size !== 'md' && `spinner-${size}`, color !== 'primary' && `spinner-${color}`]} role="status" aria-label={label}></span>
{/if}
