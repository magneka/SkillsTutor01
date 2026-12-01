<script module lang="ts">
  import type { IconName } from '../Icon/icons';
  export type AlertType = 'info' | 'success' | 'warning' | 'danger' | 'primary';
  const ICON: Record<AlertType, IconName> = { info: 'info', success: 'check', warning: 'alert', danger: 'alert', primary: 'bell' };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../../i18n/i18n.svelte';
  import Icon from '../Icon/Icon.svelte';
  import './Panels.css';

  interface Props { type?: AlertType; title?: string; dismissible?: boolean; onDismiss?: () => void; children?: Snippet; class?: string }
  let { type = 'info', title, dismissible, onDismiss, children, class: className }: Props = $props();
  let open = $state(true);
</script>

{#if open}
  <div class={['alert', `alert-${type}`, className]} role={type === 'danger' ? 'alert' : 'status'}>
    <Icon name={ICON[type]} />
    <div>{#if title}<span class="alert-title">{title}</span>{/if}{#if children}<p>{@render children()}</p>{/if}</div>
    {#if dismissible}
      <button type="button" class="alert-close" aria-label={t('actions.dismiss')} onclick={() => { open = false; onDismiss?.(); }}><Icon name="x" /></button>
    {/if}
  </div>
{/if}
