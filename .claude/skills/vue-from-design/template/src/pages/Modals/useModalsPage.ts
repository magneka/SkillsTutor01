import { computed, ref } from 'vue';
import { usePageText } from '../../i18n/usePageText';
import { useForm, type FormErrors } from '../../composables/useForm';
import { toast } from '../../stores/ui/ui';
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
  const open = ref<DialogKind>(null);
  const form = useForm<InviteForm>('invite', INITIAL, validate);
  const close = (result: string) => { open.value = null; toast.info(t('closed', { r: result })); };
  const err = (k: keyof InviteForm) => { const e = form.visibleErrors[k]; return e ? (Array.isArray(e) ? t(`common:${e[0]}`, e[1]) : t(`common:${e}`)) : undefined; };
  const field = (k: keyof InviteForm & string) => ({ modelValue: form.values[k], 'onUpdate:modelValue': (v: string | string[]) => form.setValue(k, v as string), error: err(k) });
  const submit = () => { if (!form.isValid) { form.touchAll(); return; } form.save(); open.value = null; toast.success(t('common:form.saved')); };
  const cancelForm = () => { form.cancel(); open.value = null; toast.info(t('common:form.cancelled')); };
  const errorCount = computed(() => Object.keys(form.visibleErrors).length);
  return { t, open, close, form, field, submit, cancelForm, errorCount };
}
