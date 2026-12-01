import { Component, computed, input, numberAttribute } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icons';
import { asTemplate, cx, type Content } from '../util';

export type PanelVariant = 'default' | 'primary' | 'secondary' | 'accent' | 'extra' | 'soft' | 'soft-accent' | 'edge' | 'dashed' | 'dark' | 'thick';

/** <section ds-panel variant="soft" heading="Title" [footer]="tpl">body</section>. `surface` = one of the site's own surfaces (.surface-N). */
@Component({
  selector: 'section[ds-panel], div[ds-panel]',
  imports: [Icon, NgTemplateOutlet],
  templateUrl: './panel.html',
  host: { '[class]': 'classes()' },
})
export class Panel {
  readonly variant = input<PanelVariant>('default');
  readonly surface = input(undefined, { transform: (v: unknown) => (v == null || v === '' ? undefined : numberAttribute(v)) });
  readonly heading = input<string>();
  readonly icon = input<IconName>();
  readonly footer = input<Content>();
  protected readonly asTemplate = asTemplate;
  protected readonly classes = computed(() => cx('panel', this.variant() !== 'default' && `panel-${this.variant()}`, !!this.surface() && `surface-${this.surface()}`));
}
