import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { usePageText } from '../../i18n/usePageText';
import { useForm, type FormErrors } from '../../hooks/useForm';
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

export function useModalsPage() {
  const { t } = usePageText('modals', { nb, nn, en });
  const [open, setOpen] = useState<DialogKind>(null);
  const form = useForm<InviteForm>('invite', INITIAL, validate);
  const close = (result: string) => { setOpen(null); toast.info(t('closed', { r: result })); };
  const err = (k: keyof InviteForm) => { const e = form.visibleErrors[k]; return e ? (Array.isArray(e) ? t(`common:${e[0]}`, e[1]) : t(`common:${e}`)) : undefined; };
  const submit = (ev: FormEvent) => { ev.preventDefault(); if (!form.isValid) { form.touchAll(); return; } form.save(); setOpen(null); toast.success(t('common:form.saved')); };
  const cancelForm = () => { form.cancel(); setOpen(null); toast.info(t('common:form.cancelled')); };
  return { t, open, setOpen, close, form, err, submit, cancelForm, errorCount: Object.keys(form.visibleErrors).length };
}
