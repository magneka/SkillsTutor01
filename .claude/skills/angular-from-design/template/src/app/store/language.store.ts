import { Injectable, computed, signal } from '@angular/core';
import { config, LOCALES, type Language } from '../theme/config';

/** The chosen language (nb default). Changing it re-renders every translated text without a reload. */
@Injectable({ providedIn: 'root' })
export class LanguageStore {
  readonly current = signal<Language>(config.i18n.defaultLanguage);
  /** Intl locale for number, date and sorting rules (nb-NO, nn-NO, en-GB). */
  readonly locale = computed(() => LOCALES[this.current()]);

  constructor() { this.set(this.current()); }

  set(lang: Language): void {
    this.current.set(lang);
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  }
}
