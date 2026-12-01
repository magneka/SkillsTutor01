import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { config } from '../../theme/config';
import { commonText } from '../../i18n/i18n';
import { Logo } from '../header/logo';
import { GRID } from '../grid/grid';

/** Footer with the site's own menu labels as link columns. */
@Component({ selector: 'ds-footer', imports: [RouterLink, Logo, GRID], templateUrl: './footer.html' })
export class Footer {
  protected readonly t = commonText();
  protected readonly brand = config.brand;
  readonly #groups = config.nav.filter((n) => n.children?.length).slice(0, 3);
  protected readonly cols = this.#groups.length ? this.#groups : [{ label: config.brand.name, children: config.nav.map((n) => n.label) }];
  protected readonly lg = this.#groups.length === 3 ? '2' : '4';
  protected readonly host = config.brand.source ? new URL(config.brand.source).hostname : null;
  protected readonly year = new Date().getFullYear();
}
