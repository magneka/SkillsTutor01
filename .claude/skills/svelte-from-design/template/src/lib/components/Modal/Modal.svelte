<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../../i18n/i18n.svelte';
  import Icon from '../Icon/Icon.svelte';
  import './Modal.css';

  interface Props { open: boolean; title: string; onClose: () => void; size?: 'md' | 'lg'; footer?: Snippet; children?: Snippet; class?: string }

  /** Native <dialog>: focus trap, Esc to close, focus returns to the opener. */
  let { open, title, onClose, size = 'md', footer, children, class: className }: Props = $props();
  let dialog = $state<HTMLDialogElement>();

  $effect(() => {
    const d = dialog; if (!d) return;
    if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
  });
</script>

<dialog bind:this={dialog} class={['modal', size === 'lg' && 'modal-lg', className]} aria-label={title}
  oncancel={(e) => { e.preventDefault(); onClose(); }} onclick={(e) => { if (e.target === dialog) onClose(); }}>
  <div class="modal-header"><h2>{title}</h2><button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label={t('actions.close')} onclick={onClose}><Icon name="x" /></button></div>
  <div class="modal-body">{@render children?.()}</div>
  {#if footer}<div class="modal-footer">{@render footer()}</div>{/if}
</dialog>
