<script lang="ts">
  import type { Snippet } from 'svelte';
  import './Forms.css';

  /** Label above, help text below; an error replaces the help text. Disabled greys out label, help and control. */
  interface Props { id: string; label: string; help?: string; error?: string; required?: boolean; disabled?: boolean; class?: string; children: Snippet }
  let { id, label, help, error, required, disabled, class: className, children }: Props = $props();
</script>

<div class={['field', error && 'is-invalid', disabled && 'is-disabled', className]}>
  <label class="field-label" for={id}>{label}{#if required}<span class="req" aria-hidden="true">*</span>{/if}</label>
  {@render children()}
  {#if help}<small class="field-help" id="{id}-h">{help}</small>{/if}
  {#if error}<small class="field-error" id="{id}-e" role="alert">{error}</small>{/if}
</div>
