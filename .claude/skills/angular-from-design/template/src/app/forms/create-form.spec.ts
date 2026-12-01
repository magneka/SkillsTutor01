import { TestBed } from '@angular/core/testing';
import { createForm, errorText, type FormErrors } from './create-form';

interface F { [k: string]: string; name: string; email: string }
const validate = (v: F): FormErrors<F> => ({ ...(v.name ? {} : { name: 'form.required' }), ...(v.email.includes('@') ? {} : { email: ['form.minLength', { n: 3 }] }) });
const make = () => TestBed.runInInjectionContext(() => createForm<F>('demo', { name: '', email: '' }, validate));

describe('createForm', () => {
  it('keeps the draft in the store across pages, validates, saves, cancels and resets', () => {
    const a = make();
    a.setValue('name', 'Kari');
    expect(a.isValid()).toBe(false);
    const b = make(); // "coming back to the page"
    expect(b.values().name).toBe('Kari');
    b.setValue('email', 'k@x.no');
    expect(b.isValid()).toBe(true);
    b.save();
    b.setValue('name', 'Changed');
    b.cancel();
    expect(b.values().name).toBe('Kari');
    b.reset();
    expect(b.values()).toEqual({ name: '', email: '' });
  });
  it('only shows errors for touched fields', () => {
    const f = make();
    expect(Object.keys(f.errors())).toEqual(['name', 'email']);
    expect(f.visibleErrors()).toEqual({});
    f.touch('email');
    expect(Object.keys(f.visibleErrors())).toEqual(['email']);
    f.touchAll();
    expect(f.errorCount()).toBe(2);
    const t = (k: string, o?: Record<string, unknown>) => `${k}${o ? JSON.stringify(o) : ''}`;
    expect(errorText(t, f.visibleErrors().email)).toBe('common:form.minLength{"n":3}');
  });
});
