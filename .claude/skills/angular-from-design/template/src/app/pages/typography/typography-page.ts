import { Component } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { config } from '../../theme/config';
import { FontSpecimen } from '../../components/typography/font-specimen';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-typography-page', imports: [FontSpecimen, PageShell, Demo], templateUrl: './typography-page.html' })
export class TypographyPage {
  protected readonly t = pageText('typography', { nb, nn, en });
  protected readonly note = config.fonts.note;
  /** One card per distinct family, with its roles. */
  protected readonly fonts = (() => {
    const f = config.fonts, roles = new Map<string, string[]>();
    ([['body', f.body], ['heading', f.heading], ['nav', f.nav], ['accent', f.accent], ['mono', f.mono]] as const).forEach(([role, fam]) => {
      if (fam) roles.set(fam, [...(roles.get(fam) ?? []), role]);
    });
    return [...roles.entries()].map(([family, r]) => ({ family, roles: r, weights: f.weights[family]?.length ? f.weights[family] : [300, 400, 500, 600, 700], mono: r.includes('mono') }));
  })();
  protected roleText(roles: string[]): string { return roles.map((r) => this.t(`r.${r}`)).join(' · '); }
  protected code(title: string): string {
    return `// ${title}\nconst primary = getComputedStyle(document.documentElement)\n  .getPropertyValue('--primary').trim();\nui.success(\`Primary: \${primary}\`);`;
  }
}
