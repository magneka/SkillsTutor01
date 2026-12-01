import { usePageText } from '../../i18n/usePageText';
import { config } from '../../theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useTypographyPage() {
  const { t } = usePageText('typography', { nb, nn, en });
  const f = config.fonts;
  // One card per distinct family, with its roles
  const roles = new Map<string, string[]>();
  ([['body', f.body], ['heading', f.heading], ['nav', f.nav], ['accent', f.accent], ['mono', f.mono]] as const).forEach(([role, fam]) => {
    if (fam) roles.set(fam, [...(roles.get(fam) ?? []), role]);
  });
  const fonts = [...roles.entries()].map(([family, r]) => ({ family, roles: r, weights: f.weights[family]?.length ? f.weights[family] : [300, 400, 500, 600, 700], mono: r.includes('mono') }));
  return { t, fonts, note: f.note };
}
