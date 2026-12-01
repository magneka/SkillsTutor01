import { pageText } from '../../lib/i18n/i18n.svelte';
import { createForm, type FormErrors } from '../../lib/forms/createForm.svelte';
import { toast } from '../../lib/stores/ui.svelte';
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

export function createModalsPage() {
  const t = pageText('modals', { nb, nn, en });
  let open = $state<DialogKind>(null);
  const form = createForm<InviteForm>('invite', INITIAL, validate);
  return {
    t, form,
    get open() { return open; },
    setOpen(k: DialogKind) { open = k; },
    close(result: string) { open = null; toast.info(t('closed', { r: result })); },
    err(k: keyof InviteForm) { const e = form.visibleErrors[k]; return e ? (Array.isArray(e) ? t(`common:${e[0]}`, e[1]) : t(`common:${e}`)) : undefined; },
    submit(ev: SubmitEvent) { ev.preventDefault(); if (!form.isValid) { form.touchAll(); return; } form.save(); open = null; toast.success(t('common:form.saved')); },
    cancelForm() { form.cancel(); open = null; toast.info(t('common:form.cancelled')); },
  };
}
