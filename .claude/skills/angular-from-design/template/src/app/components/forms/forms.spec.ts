import { Component, signal } from '@angular/core';
import { TextField } from './text-field';
import { SelectField } from './select-field';
import { TextAreaField } from './textarea-field';
import { ChoiceGroup } from './choice-group';
import { FormAlert } from './form-alert';
import { setup } from '../../testing/setup';

@Component({
  imports: [TextField, SelectField, TextAreaField, ChoiceGroup, FormAlert],
  template: `
    <ds-text-field class="t1" label="Name" required help="Your name" [error]="error()" [(value)]="name" />
    <ds-text-field class="t2" label="Org" disabled value="ACME" />
    <ds-textarea-field class="t3" label="Message" [(value)]="msg" />
    <ds-select-field class="s1" label="Country" placeholder="Choose" [options]="opts" [(value)]="country" />
    <ds-select-field class="s2" label="Plan" disabled value="b" [options]="opts" />
    <ds-choice-group class="c1" type="checkbox" legend="Interests" [options]="opts" [(value)]="checks" />
    <ds-choice-group class="c2" type="switch" legend="Prefs" [options]="opts" value="" />
    <ds-form-alert [count]="errors()" />`,
})
class Host {
  error = signal<string | undefined>(undefined);
  name = signal(''); msg = signal(''); country = signal<string | string[]>(''); checks = signal<string | string[]>([]);
  errors = signal(0);
  opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
}

describe('Form fields', () => {
  it('shows help text, or the error instead of it, and marks required fields', async () => {
    const { $, cmp, stable } = await setup(Host);
    const input = $('ds-text-field.t1 input');
    expect($('ds-text-field.t1 .req')).not.toBeNull();
    expect($('ds-text-field.t1 label').getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-h`);
    cmp.error.set('Required'); await stable();
    expect($('ds-text-field.t1 .field').classList).toContain('is-invalid');
    expect($('ds-text-field.t1 .field-error').textContent).toBe('Required');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(`${input.id}-e`);
  });
  it('reports typed values', async () => {
    const { $, cmp, type } = await setup(Host);
    await type($('ds-text-field.t1 input'), 'Kari');
    await type($('ds-textarea-field textarea'), 'Hei');
    expect(cmp.name()).toBe('Kari');
    expect(cmp.msg()).toBe('Hei');
    const sel = $<HTMLSelectElement>('ds-select-field.s1 select');
    sel.value = 'b'; sel.dispatchEvent(new Event('change')); await type(sel, 'b');
    expect(cmp.country()).toBe('b');
  });
  it('greys out disabled selects', async () => {
    const { $ } = await setup(Host);
    expect($<HTMLSelectElement>('ds-select-field.s2 select').disabled).toBe(true);
    expect($('ds-select-field.s2 .field').classList).toContain('is-disabled');
    expect($<HTMLSelectElement>('ds-select-field.s2 select').value).toBe('b');
    expect($<HTMLInputElement>('ds-text-field.t2 input').disabled).toBe(true);
  });
  it('toggles checkbox values', async () => {
    const { $$, cmp, click } = await setup(Host);
    const boxes = $$<HTMLInputElement>('ds-choice-group.c1 input');
    await click(boxes[1]); await click(boxes[0]);
    expect(cmp.checks()).toEqual(['b', 'a']);
    await click(boxes[1]);
    expect(cmp.checks()).toEqual(['a']);
    expect($$('ds-choice-group.c2 input')[0].getAttribute('role')).toBe('switch');
  });
  it('only renders when there are errors', async () => {
    const { $, cmp, stable } = await setup(Host);
    expect($('.form-alert')).toBeNull();
    cmp.errors.set(2); await stable();
    expect($('.form-alert')?.textContent).toContain('2');
  });
});
