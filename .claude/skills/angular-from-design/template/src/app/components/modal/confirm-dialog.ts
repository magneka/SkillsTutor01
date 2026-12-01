import { Component, computed, input, output } from '@angular/core';
import { Modal } from './modal';
import { Button, type Variant } from '../buttons/button';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icons';
import { commonText } from '../../i18n/i18n';
import { flag } from '../util';

/** OK/Cancel, confirm and alert dialogs. */
@Component({ selector: 'ds-confirm-dialog', imports: [Modal, Button, Icon], templateUrl: './confirm-dialog.html' })
export class ConfirmDialog {
  readonly open = input.required<boolean>();
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly kind = input<'primary' | 'info' | 'danger'>('primary');
  readonly icon = input<IconName>('info');
  readonly confirmLabel = input<string>();
  readonly cancelLabel = input<string>();
  /** Alert style: only one button. */
  readonly alert = input(false, { transform: flag });
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
  protected readonly t = commonText();
  protected readonly variant = computed<Variant>(() => (this.kind() === 'danger' ? 'danger' : this.kind() === 'info' ? 'info' : 'primary'));
}
