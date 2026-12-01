import { pageText } from '../../lib/i18n/i18n.svelte';
import { config } from '../../lib/theme/config';
import { toast } from '../../lib/stores/ui.svelte';
import type { PanelVariant } from '../../lib/components/Panels/Panel.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createPanelsPage() {
  const t = pageText('panels', { nb, nn, en });
  const variants: PanelVariant[] = ['default', 'primary', 'secondary', 'accent', 'soft', 'soft-accent', 'edge', 'dashed', 'dark'];
  const surfaces = config.surfaces.map((s, i) => ({ ...s, n: i + 1 }));
  const notify = (kind: 'info' | 'success' | 'error') => toast[kind](t(`t.${kind}`));
  return { t, variants, siteCards: surfaces.filter((s) => s.kind === 'card'), siteBands: surfaces.filter((s) => s.kind === 'band'), notify };
}
