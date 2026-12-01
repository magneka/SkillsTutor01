import { pageText } from '../../lib/i18n/i18n.svelte';
import { ALL_PAGES } from '../../navigation';
import { config } from '../../lib/theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createHomePage() {
  const t = pageText('home', { nb, nn, en });
  return { t, brand: config.brand, pages: ALL_PAGES };
}
