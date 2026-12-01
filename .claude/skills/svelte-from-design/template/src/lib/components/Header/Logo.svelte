<script lang="ts">
  import { config } from '../../theme/config';

  let { footer = false }: { footer?: boolean } = $props();
  const file = $derived(footer ? config.brand.logoFooter || config.brand.logo : config.brand.logo);
</script>

{#if file}<img src="{import.meta.env.BASE_URL}{file}" alt={config.brand.name} />{:else}<span class="wordmark">{config.brand.name}</span>{/if}
