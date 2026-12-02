import { computed, reactive, ref } from 'vue';
import { useFormsStore, type FormValues } from '../stores/forms/forms';

/** A validator returns { field: i18nKey or [i18nKey, params] } for every invalid field. */
export type FormErrors<T> = Partial<Record<keyof T, string | [string, Record<string, unknown>]>>;
export type Validate<T> = (values: T) => FormErrors<T>;

/**
 * Form state lives in Pinia (forms store) while you type, so a half-filled form is still there when you come back.
 * Errors are only shown for touched fields; `isValid` drives the disabled state of the save button.
 * Returns a reactive object: use `form.values.name`, `form.isValid` directly (no .value).
 */
export function useForm<T extends FormValues>(formId: string, initial: T, validate: Validate<T>) {
  const store = useFormsStore();
  const values = computed(() => ({ ...initial, ...(store.drafts[formId] ?? {}) }) as T);
  const touched = ref<Partial<Record<keyof T, boolean>>>({});
  const errors = computed(() => validate(values.value));
  const isValid = computed(() => Object.keys(errors.value).length === 0);
  const visibleErrors = computed(() => Object.fromEntries(Object.entries(errors.value).filter(([k]) => (touched.value as Record<string, boolean>)[k])) as FormErrors<T>);

  const setValue = <K extends keyof T>(key: K, value: T[K]) => {
    store.updateDraft(formId, { ...values.value, [key]: value });
    touched.value = { ...touched.value, [key]: true };
  };
  const touch = (key: keyof T) => { touched.value = { ...touched.value, [key]: true }; };
  const touchAll = () => { touched.value = Object.fromEntries(Object.keys(values.value).map((k) => [k, true])) as Partial<Record<keyof T, boolean>>; };
  const reset = () => { store.resetDraft(formId); touched.value = {}; };
  const cancel = () => { store.discardDraft(formId); touched.value = {}; };
  const save = () => { store.saveForm(formId, values.value); touched.value = {}; };

  return reactive({ values, errors, visibleErrors, isValid, setValue, touch, touchAll, reset, cancel, save });
}
