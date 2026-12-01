import { computed, inject, signal } from '@angular/core';
import { FormsStore, type FormValues } from '../store/forms.store';

/** A validator returns { field: i18nKey or [i18nKey, params] } for every invalid field. */
export type FormError = string | [string, Record<string, unknown>];
export type FormErrors<T> = Partial<Record<keyof T, FormError>>;
export type Validate<T> = (values: T) => FormErrors<T>;

/**
 * Signal-based form whose values live in the forms store while you type, so a half-filled form is still there when you come back.
 * Errors are only shown for touched fields; `isValid` drives the disabled state of the save button.
 * Call it in a field initializer (injection context).
 */
export function createForm<T extends FormValues>(formId: string, initial: T, validate: Validate<T>) {
  const store = inject(FormsStore);
  const touched = signal<Partial<Record<keyof T, boolean>>>({});
  const values = computed(() => ({ ...initial, ...(store.drafts()[formId] ?? {}) }) as T);
  const errors = computed(() => validate(values()));
  const visibleErrors = computed(() => Object.fromEntries(Object.entries(errors()).filter(([k]) => touched()[k as keyof T])) as FormErrors<T>);

  return {
    values, errors, visibleErrors, touched: touched.asReadonly(),
    isValid: computed(() => Object.keys(errors()).length === 0),
    errorCount: computed(() => Object.keys(visibleErrors()).length),
    setValue<K extends keyof T>(key: K, value: T[K]): void {
      store.updateDraft(formId, { ...values(), [key]: value } as FormValues);
      touched.update((t) => ({ ...t, [key]: true }));
    },
    touch(key: keyof T): void { touched.update((t) => ({ ...t, [key]: true })); },
    touchAll(): void { touched.set(Object.fromEntries(Object.keys(values()).map((k) => [k, true])) as Partial<Record<keyof T, boolean>>); },
    reset(): void { store.resetDraft(formId); touched.set({}); },
    cancel(): void { store.discardDraft(formId); touched.set({}); },
    save(): void { store.save(formId, values()); touched.set({}); },
  };
}

export type Form<T extends FormValues> = ReturnType<typeof createForm<T>>;

/** Translates a form error (i18n key in "common:form.*", optionally with params) with the given translator. */
export function errorText(t: (key: string, opts?: Record<string, unknown>) => string, e: FormError | undefined): string | undefined {
  return e ? (Array.isArray(e) ? t(`common:${e[0]}`, e[1]) : t(`common:${e}`)) : undefined;
}
