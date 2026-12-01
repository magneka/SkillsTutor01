import { Component, inject } from '@angular/core';
import { Icon } from '../icon/icon';
import { LanguageStore } from '../../store/language.store';
import { config, type Language } from '../../theme/config';
import { commonText } from '../../i18n/i18n';

/** Language select for the top menu. The language lives in the language store; every translated text re-renders on change (no reload). */
@Component({ selector: 'ds-language-switcher', imports: [Icon], templateUrl: './language-switcher.html' })
export class LanguageSwitcher {
  protected readonly language = inject(LanguageStore);
  protected readonly languages = config.i18n.languages;
  protected readonly t = commonText();
  protected onChange(e: Event): void { this.language.set((e.target as HTMLSelectElement).value as Language); }
}
