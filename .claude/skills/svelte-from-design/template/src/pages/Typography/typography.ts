import { pageText } from '../../lib/i18n/i18n.svelte';
import { config } from '../../lib/theme/config';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createTypographyPage() {
  const t = pageText('typography', { nb, nn, en });
  const f = config.fonts;
  // One card per distinct family, with its roles
  const roles = new Map<string, string[]>();
  ([['body', f.body], ['heading', f.heading], ['nav', f.nav], ['accent', f.accent], ['mono', f.mono]] as const).forEach(([role, fam]) => {
    if (fam) roles.set(fam, [...(roles.get(fam) ?? []), role]);
  });
  const fonts = [...roles.entries()].map(([family, r]) => ({ family, roles: r, weights: f.weights[family]?.length ? f.weights[family] : [300, 400, 500, 600, 700], mono: r.includes('mono') }));
  const code = (title: string) => `// ${title}\nconst primary = getComputedStyle(document.documentElement)\n  .getPropertyValue('--primary').trim();\ntoast.success(\`Primary: \${primary}\`);`;
  return { t, fonts, note: f.note, headings: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const, code };
}
