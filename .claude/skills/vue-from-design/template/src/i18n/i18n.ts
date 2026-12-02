import i18next, { type TOptions } from 'i18next';
import { ref } from 'vue';
import { config } from '../theme/config';
import nb from './locales/nb.json';
import nn from './locales/nn.json';
import en from './locales/en.json';

// Shared texts live in ./locales/<lang>.json (namespace "common").
// Each page adds its own namespace from the nb/nn/en.json files in its folder (see usePageText).
export const i18n = i18next.createInstance();
void i18n.init({
  resources: { nb: { common: nb }, nn: { common: nn }, en: { common: en } },
  lng: config.i18n.defaultLanguage,
  fallbackLng: ['nb', 'en'],
  defaultNS: 'common',
  ns: ['common'],
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});

/** Reactive mirror of i18n.language: every t(...) in a template re-renders when it changes. */
export const currentLanguage = ref(i18n.language);
i18n.on('languageChanged', (lng) => { currentLanguage.value = lng; });

export type Translate = (key: string, options?: TOptions | string) => string;

export const makeT = (ns: string[]): Translate => (key, options) => {
  const opts: TOptions = typeof options === 'string' ? { defaultValue: options } : options ?? {};
  return i18n.t(key, { ...opts, lng: currentLanguage.value, ns }) as string;
};

/** Translator for the shared ("common") texts. */
export const t: Translate = makeT(['common']);

/** Composable for components: shared texts. */
export const useT = () => ({ t, i18n });

export default i18n;
