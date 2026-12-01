<script lang="ts">
  import { t } from '../../i18n/i18n.svelte';
  import Modal from './Modal.svelte';
  import Button, { type Variant } from '../Buttons/Button.svelte';
  import Icon from '../Icon/Icon.svelte';
  import type { IconName } from '../Icon/icons';
  import './Modal.css';

  interface Props {
    open: boolean;
    title: string;
    message: string;
    kind?: 'primary' | 'info' | 'danger';
    icon?: IconName;
    confirmLabel?: string;
    cancelLabel?: string;
    /** Alert style: only one button. */
    alert?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
  }

  /** OK/Cancel, confirm and alert dialogs. */
  let { open, title, message, kind = 'primary', icon = 'info', confirmLabel, cancelLabel, alert, onConfirm, onCancel }: Props = $props();
  const variant = $derived<Variant>(kind === 'danger' ? 'danger' : kind === 'info' ? 'info' : 'primary');
</script>

<Modal {open} {title} onClose={onCancel}>
  <div class="modal-icon {kind}"><Icon name={icon} /></div>
  <p>{message}</p>
  {#snippet footer()}
    {#if !alert}<Button appearance="outline" onclick={onCancel}>{cancelLabel ?? t('actions.cancel')}</Button>{/if}
    <Button {variant} onclick={onConfirm}>{confirmLabel ?? t('actions.ok')}</Button>
  {/snippet}
</Modal>
