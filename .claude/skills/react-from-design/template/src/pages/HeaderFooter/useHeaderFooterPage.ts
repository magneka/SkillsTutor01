import { usePageText } from '../../i18n/usePageText';
import { config } from '../../theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useHeaderFooterPage() {
  const { t } = usePageText('headerFooter', { nb, nn, en });
  return { t, siteNav: config.nav };
}
