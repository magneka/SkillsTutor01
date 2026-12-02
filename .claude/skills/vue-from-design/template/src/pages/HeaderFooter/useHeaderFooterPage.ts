import { ref } from 'vue';
import { usePageText } from '../../i18n/usePageText';
import { config } from '../../theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useHeaderFooterPage() {
  const { t } = usePageText('headerFooter', { nb, nn, en });
  const open = ref<number | null>(null);
  const toggle = (i: number) => { open.value = open.value === i ? null : i; };
  return { t, siteNav: config.nav, open, toggle };
}
