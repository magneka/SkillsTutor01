import { i18n, makeT, type Translate } from './i18n';

type Bundle = Record<string, unknown>;

/** Registers a page's own language files (nb/nn/en.json next to the page) and returns its translator (page namespace first, then common). */
export function usePageText(ns: string, bundles: Record<string, Bundle>): { t: Translate } {
  for (const [lng, res] of Object.entries(bundles)) {
    if (!i18n.hasResourceBundle(lng, ns)) i18n.addResourceBundle(lng, ns, res, true, true);
  }
  return { t: makeT([ns, 'common']) };
}
