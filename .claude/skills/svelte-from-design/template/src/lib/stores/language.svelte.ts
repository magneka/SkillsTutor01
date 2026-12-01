import { config, LOCALES, type Language } from '../theme/config';

/** The chosen language (nb default). Changing it re-renders every translated text without a reload. */
class LanguageStore {
  current = $state<Language>(config.i18n.defaultLanguage);
  /** Intl locale for number, date and sorting rules (nb-NO, nn-NO, en-GB). */
  get locale(): string { return LOCALES[this.current]; }
  set(lang: Language) {
    this.current = lang;
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  }
}

export const language = new LanguageStore();
