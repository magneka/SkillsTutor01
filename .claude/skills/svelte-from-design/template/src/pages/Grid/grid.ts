import { pageText } from '../../lib/i18n/i18n.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createGridPage() {
  const t = pageText('grid', { nb, nn, en });
  const tiers = [['xs', '<576px', '.col-* / .col-xs-*', '100%'], ['sm', '576px', '.col-sm-*', '540px'], ['md', '768px', '.col-md-*', '720px'],
    ['lg', '992px', '.col-lg-*', '960px'], ['xl', '1200px', '.col-xl-*', '1140px'], ['xxl', '1400px', '.col-xxl-*', '1320px']];
  return { t, tiers };
}
