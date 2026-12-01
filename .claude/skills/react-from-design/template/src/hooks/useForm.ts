import { useCallback, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../reduxstore/hooks';
import { discardDraft, resetDraft, saveForm, updateDraft, type FormValues } from '../reduxstore/forms/formsSlice';

/** A validator returns { field: i18nKey or [i18nKey, params] } for every invalid field. */
export type FormErrors<T> = Partial<Record<keyof T, string | [string, Record<string, unknown>]>>;
export type Validate<T> = (values: T) => FormErrors<T>;

/**
 * Form state lives in Redux (forms slice) while you type, so a half-filled form is still there when you come back.
 * Errors are only shown for touched fields; `isValid` drives the disabled state of the save button.
 */
export function useForm<T extends FormValues>(formId: string, initial: T, validate: Validate<T>) {
  const dispatch = useAppDispatch();
  const draft = useAppSelector((s) => s.forms.drafts[formId]) as T | undefined;
  const values = useMemo(() => ({ ...initial, ...(draft ?? {}) }) as T, [draft, initial]);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const errors = useMemo(() => validate(values), [validate, values]);
  const isValid = Object.keys(errors).length === 0;
  const visibleErrors = useMemo(() => Object.fromEntries(Object.entries(errors).filter(([k]) => touched[k as keyof T])) as FormErrors<T>, [errors, touched]);

  const setValue = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    dispatch(updateDraft({ formId, values: { ...values, [key]: value } }));
    setTouched((t) => ({ ...t, [key]: true }));
  }, [dispatch, formId, values]);
  const touch = useCallback((key: keyof T) => setTouched((t) => ({ ...t, [key]: true })), []);
  const touchAll = useCallback(() => setTouched(Object.fromEntries(Object.keys(values).map((k) => [k, true])) as Partial<Record<keyof T, boolean>>), [values]);
  const reset = useCallback(() => { dispatch(resetDraft(formId)); setTouched({}); }, [dispatch, formId]);
  const cancel = useCallback(() => { dispatch(discardDraft(formId)); setTouched({}); }, [dispatch, formId]);
  const save = useCallback(() => { dispatch(saveForm({ formId, values })); setTouched({}); }, [dispatch, formId, values]);

  return { values, errors, visibleErrors, isValid, setValue, touch, touchAll, reset, cancel, save };
}
