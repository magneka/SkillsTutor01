import { t, pageText } from './i18n.svelte';
import { language } from '../stores/language.svelte';
import { navigate, router } from '../router/router.svelte';

afterEach(() => language.set('nb'));

describe('i18n', () => {
  it('translates shared texts in the chosen language, nb by default, with plurals', () => {
    expect(t('menu.forms')).toBe('Skjema');
    language.set('en');
    expect(t('menu.forms')).toBe('Forms');
    expect(t('table.rowsCount', { count: 1 })).toBe('1 row');
    expect(document.documentElement.lang).toBe('en');
  });
  it('registers page namespaces that fall back to the shared texts', () => {
    const pt = pageText('demo', { nb: { hello: 'Hei' }, nn: { hello: 'Hei' }, en: { hello: 'Hello' } });
    expect(pt('hello')).toBe('Hei');
    expect(pt('common:actions.save')).toBe('Lagre');
    language.set('en');
    expect(pt('hello')).toBe('Hello');
  });
});

describe('router', () => {
  it('navigates and marks the active page', () => {
    navigate('/forms');
    expect(router.path).toBe('/forms');
    expect(location.pathname).toBe('/forms');
    expect(router.isActive('/forms')).toBe(true);
    expect(router.isActive('/')).toBe(false);
  });
});
