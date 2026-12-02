import { effectScope } from 'vue';
import { useForm, type FormErrors } from './useForm';

type F = { [k: string]: string; name: string };
const INITIAL: F = { name: '' };
const validate = (v: F): FormErrors<F> => (v.name ? {} : { name: 'form.required' });
/** Runs the composable in its own scope, like a mounted component; stop() = unmount. */
const mount = (id: string) => { const scope = effectScope(); const form = scope.run(() => useForm<F>(id, INITIAL, validate))!; return { form, unmount: () => scope.stop() }; };

describe('useForm', () => {
  it('keeps the draft in the store across unmounts, validates, saves, cancels and resets', () => {
    const first = mount('demo');
    expect(first.form.isValid).toBe(false);
    first.form.setValue('name', 'Kari');
    expect(first.form.isValid).toBe(true);
    first.unmount();

    const again = mount('demo').form;
    expect(again.values.name).toBe('Kari'); // still there after leaving and coming back
    again.save();
    again.setValue('name', 'Changed');
    again.cancel();
    expect(again.values.name).toBe('Kari'); // cancel = back to last saved
    again.reset();
    expect(again.values.name).toBe(''); // reset = back to initial
  });
  it('only shows errors for touched fields', () => {
    const { form } = mount('demo2');
    expect(form.visibleErrors).toEqual({});
    form.touch('name');
    expect(form.visibleErrors).toEqual({ name: 'form.required' });
  });
});
