import { defineStore } from 'pinia';
import { config, LOCALES, type Language } from '../../theme/config';
import { i18n } from '../../i18n/i18n';

/** The chosen language. i18next and <html lang> follow it (no reload). */
export const useLanguageStore = defineStore('language', {
  state: () => ({ language: config.i18n.defaultLanguage as Language }),
  getters: {
    locale: (s) => LOCALES[s.language],
  },
  actions: {
    setLanguage(language: Language) {
      this.language = language;
      if (i18n.language !== language) void i18n.changeLanguage(language);
      if (typeof document !== 'undefined') document.documentElement.lang = language;
    },
  },
});
