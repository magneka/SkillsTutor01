import { TestBed } from '@angular/core/testing';
import { commonText, pageText } from './i18n';
import { LanguageStore } from '../store/language.store';

describe('i18n', () => {
  it('translates shared texts in the chosen language, nb by default, with plurals', () => {
    const t = TestBed.runInInjectionContext(() => commonText());
    expect(t('actions.cancel')).toBe('Avbryt');
    expect(t('form.errorsCount', { count: 1 })).toMatch(/^1 /);
    TestBed.inject(LanguageStore).set('en');
    expect(t('actions.cancel')).toBe('Cancel');
    expect(t('form.errorsCount', { count: 2 })).toBe('2 fields need your attention.');
  });
  it('registers page namespaces that fall back to the shared texts', () => {
    const t = TestBed.runInInjectionContext(() => pageText('demoPage', { nb: { hello: 'Hei' }, nn: { hello: 'Hei' }, en: { hello: 'Hello' } }));
    expect(t('hello')).toBe('Hei');
    expect(t('common:actions.save')).toBe('Lagre');
    TestBed.inject(LanguageStore).set('en');
    expect(t('hello')).toBe('Hello');
  });
});
