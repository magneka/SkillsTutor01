import { pageText } from '../../lib/i18n/i18n.svelte';
import { createForm, type FormErrors } from '../../lib/forms/createForm.svelte';
import { toast } from '../../lib/stores/ui.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export interface ProfileForm {
  [key: string]: string | boolean | string[];
  name: string; email: string; password: string; phone: string; team: string; start: string; website: string;
  country: string; skills: string[]; members: string[]; message: string; contact: string; interests: string[]; prefs: string[]; terms: string[];
}

export const INITIAL: ProfileForm = {
  name: '', email: '', password: '', phone: '', team: '5', start: '', website: '', country: '', skills: [], members: [], message: '',
  contact: '', interests: [], prefs: [], terms: [],
};

/** Returns i18n keys (common:form.*) for each invalid field. */
export function validateProfile(v: ProfileForm): FormErrors<ProfileForm> {
  const e: FormErrors<ProfileForm> = {};
  if (!v.name.trim()) e.name = 'form.required'; else if (v.name.trim().length < 2) e.name = ['form.minLength', { n: 2 }];
  if (!v.email.trim()) e.email = 'form.required'; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = 'form.email';
  if (!v.password) e.password = 'form.required'; else if (v.password.length < 8) e.password = ['form.minLength', { n: 8 }];
  if (v.phone && !/^[0-9 +]{8,}$/.test(v.phone)) e.phone = 'form.pattern';
  const n = Number(v.team); if (!v.team || Number.isNaN(n) || n < 1 || n > 500) e.team = ['form.range', { min: 1, max: 500 }];
  if (!v.start) e.start = 'form.required';
  if (v.website && !/^https?:\/\/\S+\.\S+/.test(v.website)) e.website = 'form.pattern';
  if (!v.country) e.country = 'form.choose';
  if (!v.members.length) e.members = 'form.chooseOne';
  if (v.message.trim().length < 10) e.message = v.message ? ['form.minLength', { n: 10 }] : 'form.required';
  if (!v.contact) e.contact = 'form.choose';
  if (!v.terms.includes('yes')) e.terms = 'form.terms';
  return e;
}

export const PEOPLE = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Margaret Hamilton', 'Barbara Liskov', 'Dennis Ritchie', 'Radia Perlman', 'Katherine Johnson', 'Donald Knuth', 'Hedy Lamarr'];
export const COLUMNS = ['id', 'name', 'role', 'status', 'projects', 'joined', 'email', 'phone', 'location'];

export function createFormsPage() {
  const t = pageText('forms', { nb, nn, en });
  const form = createForm<ProfileForm>('profile', INITIAL, validateProfile);
  // stand-alone dual list demo (not part of the saved form): ordered columns with a locked first column
  let columns = $state<string[]>(['id', 'name', 'role']);
  return {
    t, form,
    /** Translated error for a field, only once it has been touched. */
    err(k: keyof ProfileForm) {
      const e = form.visibleErrors[k];
      return e ? (Array.isArray(e) ? t(`common:${e[0]}`, e[1]) : t(`common:${e}`)) : undefined;
    },
    /** onChange handler for a field. */
    set: (k: keyof ProfileForm) => (val: string | string[]) => form.setValue(k, val),
    submit(ev: SubmitEvent) {
      ev.preventDefault();
      if (!form.isValid) { form.touchAll(); return; }
      form.save();
      toast.success(t('common:form.saved'));
    },
    reset() { form.reset(); toast.info(t('common:form.resetDone')); },
    cancel() { form.cancel(); toast.info(t('common:form.cancelled')); },
    get columns() { return columns; },
    setColumns(v: string[]) { columns = v; },
  };
}
