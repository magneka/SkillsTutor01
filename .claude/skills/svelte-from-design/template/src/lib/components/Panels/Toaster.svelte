<script lang="ts">
  import { toasts } from '../../stores/ui.svelte';
  import { t } from '../../i18n/i18n.svelte';
  import Icon from '../Icon/Icon.svelte';
  import './Panels.css';

  // Toast stack in the design system's own .toast styles. Show one with toast.success('…') from stores/ui.svelte.
</script>

<div class="toast-stack" role="status" aria-live="polite">
  {#each toasts.items as item (item.id)}
    <div class={['toast', item.type !== 'info' && `toast-${item.type}`]}>
      <Icon name={item.type === 'danger' ? 'alert' : item.type === 'success' ? 'check' : 'bell'} />
      <div style="flex:1">{item.text}</div>
      <button type="button" class="alert-close" aria-label={t('actions.close')} onclick={() => toasts.dismiss(item.id)}><Icon name="x" /></button>
    </div>
  {/each}
</div>
