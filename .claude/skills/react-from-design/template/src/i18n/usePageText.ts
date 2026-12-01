import { useTranslation } from 'react-i18next';
import i18n from './i18n';

type Bundle = Record<string, unknown>;

/** Registers a page's own language files (nb/nn/en.json next to the page) and returns its translator. */
export function usePageText(ns: string, bundles: Record<string, Bundle>) {
  for (const [lng, res] of Object.entries(bundles)) {
    if (!i18n.hasResourceBundle(lng, ns)) i18n.addResourceBundle(lng, ns, res, true, true);
  }
  return useTranslation([ns, 'common']);
}
