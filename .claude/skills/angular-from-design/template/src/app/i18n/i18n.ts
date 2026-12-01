import { inject } from '@angular/core';
import i18next, { type TOptions } from 'i18next';
import { config } from '../theme/config';
import { LanguageStore } from '../store/language.store';
import nb from './locales/nb.json';
import nn from './locales/nn.json';
import en from './locales/en.json';

// Shared texts live in ./locales/<lang>.json (namespace "common").
// Each page adds its own namespace from the nb/nn/en.json files in its folder (see pageText).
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

export type Translate = (key: string, options?: TOptions | string) => string;
type Bundle = Record<string, unknown>;

/** Builds a translator. It reads the language signal, so every {{ t('…') }} in a template re-renders when the language changes. */
function make(ns: string[], language: LanguageStore): Translate {
  return (key, options) => {
    const opts: TOptions = typeof options === 'string' ? { defaultValue: options } : options ?? {};
    return i18n.t(key, { ...opts, lng: language.current(), ns }) as string;
  };
}

/** Translator for the shared ("common") texts. Call it in a field initializer (injection context). */
export function commonText(): Translate {
  return make(['common'], inject(LanguageStore));
}

/** Registers a page's own language files (nb/nn/en.json next to the page) and returns its translator (page namespace first, then common). */
export function pageText(ns: string, bundles: Record<string, Bundle>): Translate {
  for (const [lng, res] of Object.entries(bundles)) {
    if (!i18n.hasResourceBundle(lng, ns)) i18n.addResourceBundle(lng, ns, res, true, true);
  }
  return make([ns, 'common'], inject(LanguageStore));
}
