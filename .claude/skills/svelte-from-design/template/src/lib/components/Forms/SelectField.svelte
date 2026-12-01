<script lang="ts">
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import FieldShell from './FieldShell.svelte';
  import { describedBy, type FieldBase } from './field';

  type Props = FieldBase & Omit<HTMLSelectAttributes, keyof FieldBase | 'value'> & {
    /** A string, or the chosen values when `multiple`. */
    value?: string | string[];
    options: { value: string; label: string }[];
    placeholder?: string;
    onChange?: (value: string | string[]) => void;
  };
  let { label, help, error, required, disabled, class: className, value = $bindable(''), options, placeholder, onChange, id, multiple, ...rest }: Props = $props();
  const auto = $props.id();
  const fid = $derived(id ?? auto);
  const isSel = (v: string) => (Array.isArray(value) ? value.includes(v) : value === v);
</script>

<FieldShell id={fid} {label} {help} {error} {required} {disabled} class={className}>
  <select id={fid} {multiple} {required} {disabled} aria-invalid={!!error} aria-describedby={describedBy(fid, help, error)}
    onchange={(e) => { const s = e.currentTarget; value = multiple ? [...s.selectedOptions].map((o) => o.value) : s.value; onChange?.(value); }} {...rest}>
    {#if placeholder && !multiple}<option value="" selected={value === ''}>{placeholder}</option>{/if}
    {#each options as o (o.value)}<option value={o.value} selected={isSel(o.value)}>{o.label}</option>{/each}
  </select>
</FieldShell>
