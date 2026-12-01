import { createForm, type FormErrors } from './createForm.svelte';

type F = { [k: string]: string; name: string };
const INITIAL: F = { name: '' };
const validate = (v: F): FormErrors<F> => (v.name ? {} : { name: 'form.required' });

describe('createForm', () => {
  it('keeps the draft in the store across pages, validates, saves, cancels and resets', () => {
    const first = createForm<F>('demo', INITIAL, validate);
    expect(first.isValid).toBe(false);
    first.setValue('name', 'Kari');
    expect(first.isValid).toBe(true);

    const again = createForm<F>('demo', INITIAL, validate); // same form id, e.g. after leaving and coming back
    expect(again.values.name).toBe('Kari');
    again.save();
    again.setValue('name', 'Changed');
    again.cancel();
    expect(again.values.name).toBe('Kari'); // cancel = back to last saved
    again.reset();
    expect(again.values.name).toBe(''); // reset = back to initial
  });
  it('only shows errors for touched fields', () => {
    const form = createForm<F>('demo2', INITIAL, validate);
    expect(form.visibleErrors).toEqual({});
    form.touch('name');
    expect(form.visibleErrors).toEqual({ name: 'form.required' });
    expect(form.errorCount).toBe(1);
  });
});
