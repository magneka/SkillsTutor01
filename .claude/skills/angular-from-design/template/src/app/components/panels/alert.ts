import { Component, computed, input, output, signal } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icons';
import { commonText } from '../../i18n/i18n';
import { flag } from '../util';

export type AlertType = 'info' | 'success' | 'warning' | 'danger' | 'primary';
const ICON: Record<AlertType, IconName> = { info: 'info', success: 'check', warning: 'alert', danger: 'alert', primary: 'bell' };

/** <div ds-alert type="warning" heading="Title" dismissible>Message</div> */
@Component({
  selector: 'div[ds-alert]',
  imports: [Icon],
  templateUrl: './alert.html',
  host: {
    '[class]': "'alert alert-' + type()",
    '[attr.role]': "type() === 'danger' ? 'alert' : 'status'",
    '[style.display]': "open() ? null : 'none'",
  },
})
export class Alert {
  readonly type = input<AlertType>('info');
  readonly heading = input<string>();
  readonly dismissible = input(false, { transform: flag });
  readonly dismissed = output<void>();
  protected readonly t = commonText();
  protected readonly open = signal(true);
  protected readonly icon = computed(() => ICON[this.type()]);

  protected dismiss(): void { this.open.set(false); this.dismissed.emit(); }
}
