import { usePageText } from '../../i18n/usePageText';
import { toast } from '../../stores/ui/ui';
import { config } from '../../theme/config';
import type { PanelVariant } from '../../components/Panels/types';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function usePanelsPage() {
  const { t } = usePageText('panels', { nb, nn, en });
  const variants: PanelVariant[] = ['default', 'primary', 'secondary', 'accent', 'soft', 'soft-accent', 'edge', 'dashed', 'dark'];
  const surfaces = config.surfaces.map((s, i) => ({ ...s, n: i + 1 }));
  const notify = (kind: 'info' | 'success' | 'error') => toast[kind](t(`t.${kind}`));
  return { t, variants, siteCards: surfaces.filter((s) => s.kind === 'card'), siteBands: surfaces.filter((s) => s.kind === 'band'), notify };
}
