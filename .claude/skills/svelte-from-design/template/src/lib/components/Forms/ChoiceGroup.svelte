<script lang="ts">
  import './Forms.css';

  interface Props {
    type: 'radio' | 'checkbox' | 'switch';
    legend: string;
    options: { value: string; label: string; disabled?: boolean }[];
    /** radio: the chosen value; checkbox/switch: the checked values */
    value: string | string[];
    onChange?: (value: string | string[]) => void;
    help?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
  }
  let { type, legend, options, value = $bindable(), onChange, help, error, required, disabled }: Props = $props();
  const name = $props.id();
  const checked = (v: string) => (Array.isArray(value) ? value.includes(v) : value === v);
  const toggle = (v: string) => {
    if (type === 'radio') value = v;
    else { const arr = Array.isArray(value) ? value : []; value = arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]; }
    onChange?.(value);
  };
</script>

<fieldset class={['field', error && 'is-invalid', disabled && 'is-disabled']} {disabled}>
  <legend class="field-label">{legend}{#if required}<span class="req" aria-hidden="true">*</span>{/if}</legend>
  {#each options as o (o.value)}
    <label class={['check', type === 'switch' && 'switch']}>
      <input type={type === 'radio' ? 'radio' : 'checkbox'} role={type === 'switch' ? 'switch' : undefined} {name} value={o.value}
        checked={checked(o.value)} disabled={disabled || o.disabled} aria-invalid={!!error} onchange={() => toggle(o.value)} />
      {o.label}
    </label>
  {/each}
  {#if help}<small class="field-help">{help}</small>{/if}
  {#if error}<small class="field-error" role="alert">{error}</small>{/if}
</fieldset>
