import { Component, input } from '@angular/core';
import type { IconName } from './icons';

/** <svg ds-icon name="search"></svg> — an icon from the sprite. Give it a `label` when it is the only content of a control. */
@Component({
  selector: 'svg[ds-icon]',
  templateUrl: './icon.html',
  host: {
    class: 'icon',
    '[attr.role]': "label() ? 'img' : null",
    '[attr.aria-label]': 'label() ?? null',
    '[attr.aria-hidden]': "label() ? null : 'true'",
  },
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly label = input<string>();
}
