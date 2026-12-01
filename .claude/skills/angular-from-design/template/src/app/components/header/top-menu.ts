import { Component, ElementRef, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { NAV, isGroup, type NavEntry, type NavGroup } from '../../navigation';
import { config } from '../../theme/config';
import { UiStore } from '../../store/ui.store';
import { commonText } from '../../i18n/i18n';
import { Icon } from '../icon/icon';
import { Logo } from './logo';
import { LanguageSwitcher } from './language-switcher';

/** Sticky header in the site's own menu style. It routes between the design-system pages; groups are dropdowns. */
@Component({
  selector: 'ds-top-menu',
  imports: [RouterLink, RouterLinkActive, Icon, Logo, LanguageSwitcher],
  templateUrl: './top-menu.html',
  host: { '(document:click)': 'onDocClick($event)', '(document:keydown.escape)': 'open.set(null)' },
})
export class TopMenu {
  readonly entries = input<NavEntry[]>(NAV);
  protected readonly t = commonText();
  protected readonly brand = config.brand.name;
  protected readonly isGroup = isGroup;
  protected readonly open = signal<string | null>(null);
  protected readonly mobile = signal(false);
  readonly #ui = inject(UiStore);
  readonly #el = inject(ElementRef<HTMLElement>);
  readonly #router = inject(Router);
  /** Current path, updated on every navigation (also closes the menus). */
  protected readonly url = toSignal(this.#router.events.pipe(filter((e) => e instanceof NavigationEnd), map((e) => {
    this.open.set(null); this.mobile.set(false);
    return (e as NavigationEnd).urlAfterRedirects;
  })), { initialValue: this.#router.url });

  protected groupActive(g: NavGroup): boolean {
    const path = this.url().split(/[?#]/)[0];
    return g.children.some((c) => path === c.path || path.startsWith(c.path + '/'));
  }
  protected toggle(key: string): void { this.open.set(this.open() === key ? null : key); }
  protected onDocClick(e: MouseEvent): void {
    const nav = (this.#el.nativeElement as HTMLElement).querySelector('#main-nav');
    if (!nav?.contains(e.target as Node)) this.open.set(null);
  }
  protected search(e: SubmitEvent): void {
    e.preventDefault();
    const q = new FormData(e.target as HTMLFormElement).get('q') as string;
    this.#ui.info(this.t('app.searchToast', { q: q || '…' }));
  }
}
