import { Component, computed, inject, signal } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { createForm, errorText } from '../../forms/create-form';
import { UiStore } from '../../store/ui.store';
import { TextField } from '../../components/forms/text-field';
import { SelectField } from '../../components/forms/select-field';
import { TextAreaField } from '../../components/forms/textarea-field';
import { ChoiceGroup } from '../../components/forms/choice-group';
import { DualList, type DualListOption } from '../../components/forms/dual-list';
import { FormAlert } from '../../components/forms/form-alert';
import { Button } from '../../components/buttons/button';
import { GRID } from '../../components/grid/grid';
import { PageShell, Demo } from '../page-shell';
import { INITIAL, validateProfile, PEOPLE, COLUMNS, type ProfileForm } from './profile-form';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({
  selector: 'ds-forms-page',
  imports: [TextField, SelectField, TextAreaField, ChoiceGroup, DualList, FormAlert, Button, GRID, PageShell, Demo],
  templateUrl: './forms-page.html',
})
export class FormsPage {
  protected readonly t = pageText('forms', { nb, nn, en });
  protected readonly form = createForm<ProfileForm>('profile', INITIAL, validateProfile);
  readonly #ui = inject(UiStore);
  /** Stand-alone dual list demo (not part of the saved form): ordered columns with a locked first column. */
  protected readonly columns = signal<string[]>(['id', 'name', 'role']);

  protected readonly opts = computed(() => ({
    country: ['no', 'se', 'dk', 'fi'].map((c) => ({ value: c, label: this.t(`c.${c}`) })),
    skills: ['Design', 'Frontend', 'Backend', 'Data', 'DevOps'].map((x) => ({ value: x, label: x })),
    people: PEOPLE.map((p) => ({ value: p, label: p })),
    contact: ['email', 'phone', 'none'].map((c) => ({ value: c, label: this.t(`ct.${c}`) })),
    interests: ['news', 'events', 'product'].map((c) => ({ value: c, label: this.t(`i.${c}`) })),
    prefs: [{ value: 'dark', label: this.t('dark') }],
    terms: [{ value: 'yes', label: this.t('terms') }],
    columns: [...COLUMNS.map((c) => ({ value: c, label: this.t(`col.${c}`), locked: c === 'id' })), { value: 'salary', label: this.t('col.salary'), disabled: true }] as DualListOption[],
    perms: ['read', 'write', 'delete', 'share', 'admin'].map((p) => ({ value: p, label: this.t(`perm.${p}`) })),
    plan: [{ value: 'b', label: 'Business' }],
    news: [{ value: 'news', label: this.t('i.news') }],
  }));

  /** Translated error for a field, only once it has been touched. */
  protected err(k: keyof ProfileForm): string | undefined { return errorText(this.t, this.form.visibleErrors()[k]); }
  protected set(k: keyof ProfileForm, v: string | string[]): void { this.form.setValue(k, v); }
  protected submit(ev: Event): void {
    ev.preventDefault();
    if (!this.form.isValid()) { this.form.touchAll(); return; }
    this.form.save();
    this.#ui.success(this.t('common:form.saved'));
  }
  protected reset(): void { this.form.reset(); this.#ui.info(this.t('common:form.resetDone')); }
  protected cancel(): void { this.form.cancel(); this.#ui.info(this.t('common:form.cancelled')); }
}
