import { Component, inject, signal } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { createForm, errorText, type FormErrors } from '../../forms/create-form';
import { UiStore } from '../../store/ui.store';
import { Button } from '../../components/buttons/button';
import { ConfirmDialog } from '../../components/modal/confirm-dialog';
import { Modal } from '../../components/modal/modal';
import { TextField } from '../../components/forms/text-field';
import { SelectField } from '../../components/forms/select-field';
import { FormAlert } from '../../components/forms/form-alert';
import { GRID } from '../../components/grid/grid';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export type DialogKind = 'okcancel' | 'confirm' | 'alert' | 'form' | null;
export interface InviteForm { [key: string]: string; name: string; email: string; role: string }
const INITIAL: InviteForm = { name: '', email: '', role: '' };
const validate = (v: InviteForm): FormErrors<InviteForm> => {
  const e: FormErrors<InviteForm> = {};
  if (v.name.trim().length < 2) e.name = v.name ? ['form.minLength', { n: 2 }] : 'form.required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = v.email ? 'form.email' : 'form.required';
  if (!v.role) e.role = 'form.choose';
  return e;
};

@Component({
  selector: 'ds-modals-page',
  imports: [Button, ConfirmDialog, Modal, TextField, SelectField, FormAlert, GRID, PageShell, Demo],
  templateUrl: './modals-page.html',
})
export class ModalsPage {
  protected readonly t = pageText('modals', { nb, nn, en });
  protected readonly form = createForm<InviteForm>('invite', INITIAL, validate);
  protected readonly open = signal<DialogKind>(null);
  readonly #ui = inject(UiStore);

  protected roles() { return ['viewer', 'editor', 'admin'].map((r) => ({ value: r, label: this.t(`r.${r}`) })); }
  protected err(k: keyof InviteForm): string | undefined { return errorText(this.t, this.form.visibleErrors()[k]); }
  protected close(result: string): void { this.open.set(null); this.#ui.info(this.t('closed', { r: result })); }
  protected submit(ev: Event): void {
    ev.preventDefault();
    if (!this.form.isValid()) { this.form.touchAll(); return; }
    this.form.save(); this.open.set(null); this.#ui.success(this.t('common:form.saved'));
  }
  protected cancelForm(): void { this.form.cancel(); this.open.set(null); this.#ui.info(this.t('common:form.cancelled')); }
  protected setRole(v: string | string[]): void { this.form.setValue('role', v as string); }
}
