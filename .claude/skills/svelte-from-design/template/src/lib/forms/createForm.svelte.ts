import { forms, type FormValues } from '../stores/forms.svelte';

/** A validator returns { field: i18nKey or [i18nKey, params] } for every invalid field. */
export type FormErrors<T> = Partial<Record<keyof T, string | [string, Record<string, unknown>]>>;
export type Validate<T> = (values: T) => FormErrors<T>;

/**
 * Form state lives in the forms store while you type, so a half-filled form is still there when you come back.
 * Errors are only shown for touched fields; `isValid` drives the disabled state of the save button.
 */
export function createForm<T extends FormValues>(formId: string, initial: T, validate: Validate<T>) {
  let touched = $state<Partial<Record<keyof T, boolean>>>({});
  const values = $derived({ ...initial, ...(forms.drafts[formId] ?? {}) } as T);
  const errors = $derived(validate(values));
  const visibleErrors = $derived(Object.fromEntries(Object.entries(errors).filter(([k]) => touched[k as keyof T])) as FormErrors<T>);

  return {
    get values() { return values; },
    get errors() { return errors; },
    get visibleErrors() { return visibleErrors; },
    get isValid() { return Object.keys(errors).length === 0; },
    get errorCount() { return Object.keys(visibleErrors).length; },
    setValue<K extends keyof T>(key: K, value: T[K]) {
      forms.updateDraft(formId, { ...$state.snapshot(values), [key]: value } as FormValues);
      touched = { ...touched, [key]: true };
    },
    touch(key: keyof T) { touched = { ...touched, [key]: true }; },
    touchAll() { touched = Object.fromEntries(Object.keys(values).map((k) => [k, true])) as Partial<Record<keyof T, boolean>>; },
    reset() { forms.resetDraft(formId); touched = {}; },
    cancel() { forms.discardDraft(formId); touched = {}; },
    save() { forms.save(formId, values); touched = {}; },
  };
}

export type Form<T extends FormValues> = ReturnType<typeof createForm<T>>;
