import { computed, useId } from 'vue';

export interface FieldProps { label: string; help?: string; error?: string; required?: boolean; disabled?: boolean; id?: string }

/** Stable id and aria-describedby (help + error) for a field. */
export function useField(props: FieldProps) {
  const auto = useId();
  const fid = computed(() => props.id ?? auto);
  const describedBy = computed(() => [props.help && `${fid.value}-h`, props.error && `${fid.value}-e`].filter(Boolean).join(' ') || undefined);
  return { fid, describedBy };
}
