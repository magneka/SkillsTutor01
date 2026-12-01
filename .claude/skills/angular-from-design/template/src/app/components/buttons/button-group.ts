import { Component, input } from '@angular/core';

/** <div ds-button-group label="View">…buttons…</div> */
@Component({
  selector: 'div[ds-button-group]',
  template: '<ng-content />',
  host: { class: 'btn-group', role: 'group', '[attr.aria-label]': 'label()' },
})
export class ButtonGroup {
  readonly label = input.required<string>();
}
