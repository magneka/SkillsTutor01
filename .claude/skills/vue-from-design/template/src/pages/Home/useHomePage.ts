import { usePageText } from '../../i18n/usePageText';
import { ALL_PAGES } from '../../navigation';
import { config } from '../../theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useHomePage() {
  const { t } = usePageText('home', { nb, nn, en });
  return { t, brand: config.brand, pages: ALL_PAGES };
}
