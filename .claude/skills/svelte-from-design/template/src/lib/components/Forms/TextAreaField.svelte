<script lang="ts">
  import type { HTMLTextareaAttributes } from 'svelte/elements';
  import FieldShell from './FieldShell.svelte';
  import { describedBy, type FieldBase } from './field';

  type Props = FieldBase & Omit<HTMLTextareaAttributes, keyof FieldBase | 'value'> & {
    value?: string;
    onChange?: (value: string) => void;
  };
  let { label, help, error, required, disabled, class: className, value = $bindable(''), onChange, id, ...rest }: Props = $props();
  const auto = $props.id();
  const fid = $derived(id ?? auto);
</script>

<FieldShell id={fid} {label} {help} {error} {required} {disabled} class={className}>
  <textarea id={fid} {value} {required} {disabled} aria-invalid={!!error} aria-describedby={describedBy(fid, help, error)}
    oninput={(e) => { value = e.currentTarget.value; onChange?.(value); }} {...rest}></textarea>
</FieldShell>
