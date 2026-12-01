import { Component, signal } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { config } from '../../theme/config';
import { Icon } from '../../components/icon/icon';
import { Logo } from '../../components/header/logo';
import { PageShell } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

/** The site's original menu items, rendered with the same header styles (static example). */
@Component({ selector: 'ds-header-footer-page', imports: [Icon, Logo, PageShell], templateUrl: './header-footer-page.html' })
export class HeaderFooterPage {
  protected readonly t = pageText('headerFooter', { nb, nn, en });
  protected readonly siteNav = config.nav;
  protected readonly open = signal<number | null>(null);
  protected toggle(i: number): void { this.open.set(this.open() === i ? null : i); }
}
