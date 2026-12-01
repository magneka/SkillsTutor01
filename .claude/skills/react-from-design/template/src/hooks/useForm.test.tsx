import { act, renderHook } from '@testing-library/react';
import { Provider } from 'react-redux';
import type { ReactNode } from 'react';
import { makeStore } from '../reduxstore/store';
import { useForm, type FormErrors } from './useForm';

type F = { [k: string]: string; name: string };
const INITIAL: F = { name: '' };
const validate = (v: F): FormErrors<F> => (v.name ? {} : { name: 'form.required' });

describe('useForm', () => {
  it('keeps the draft in Redux across unmounts, validates, saves, cancels and resets', () => {
    const store = makeStore();
    const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
    const first = renderHook(() => useForm<F>('demo', INITIAL, validate), { wrapper });
    expect(first.result.current.isValid).toBe(false);
    act(() => first.result.current.setValue('name', 'Kari'));
    expect(first.result.current.isValid).toBe(true);
    first.unmount();

    const again = renderHook(() => useForm<F>('demo', INITIAL, validate), { wrapper });
    expect(again.result.current.values.name).toBe('Kari'); // still there after leaving and coming back
    act(() => again.result.current.save());
    act(() => again.result.current.setValue('name', 'Changed'));
    act(() => again.result.current.cancel());
    expect(again.result.current.values.name).toBe('Kari'); // cancel = back to last saved
    act(() => again.result.current.reset());
    expect(again.result.current.values.name).toBe(''); // reset = back to initial
  });
  it('only shows errors for touched fields', () => {
    const store = makeStore();
    const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
    const { result } = renderHook(() => useForm<F>('demo2', INITIAL, validate), { wrapper });
    expect(result.current.visibleErrors).toEqual({});
    act(() => result.current.touch('name'));
    expect(result.current.visibleErrors).toEqual({ name: 'form.required' });
  });
});
