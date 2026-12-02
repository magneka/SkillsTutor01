import { usePageText } from '../../i18n/usePageText';
import { config } from '../../theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useColorsPage() {
  const { t } = usePageText('colors', { nb, nn, en });
  return {
    t,
    brand: ['primary', 'secondary', 'accent', 'extra1', 'extra2'],
    neutrals: ['bg', 'surface', 'surface-2', 'text', 'muted', 'border'],
    semantic: ['success', 'warning', 'danger', 'info'],
    surfaces: config.surfaces,
    sources: Object.entries(config.sources),
    colors: config.colors as Record<string, string>,
    source: config.brand.source,
    space: [4, 8, 12, 16, 24, 32, 48, 64],
    radii: ['0', 'var(--radius-sm)', 'var(--radius)', 'var(--radius-lg)', 'var(--radius-pill)'],
  };
}
