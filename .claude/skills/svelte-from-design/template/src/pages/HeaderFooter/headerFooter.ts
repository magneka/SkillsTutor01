import { pageText } from '../../lib/i18n/i18n.svelte';
import { config } from '../../lib/theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createHeaderFooterPage() {
  const t = pageText('headerFooter', { nb, nn, en });
  return { t, siteNav: config.nav };
}
