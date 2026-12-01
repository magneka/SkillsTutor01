import { Component, ElementRef, TemplateRef, effect, input, output, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Icon } from '../icon/icon';
import { commonText } from '../../i18n/i18n';

/** Native <dialog>: focus trap, Esc to close, focus returns to the opener. Body = content, footer = an <ng-template>. */
@Component({ selector: 'ds-modal', imports: [Icon, NgTemplateOutlet], templateUrl: './modal.html' })
export class Modal {
  readonly open = input.required<boolean>();
  readonly heading = input.required<string>();
  readonly size = input<'md' | 'lg'>('md');
  readonly footer = input<TemplateRef<unknown>>();
  readonly closed = output<void>();
  protected readonly t = commonText();
  private readonly dialogRef = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const d = this.dialogRef().nativeElement, open = this.open();
      if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
    });
  }
  protected onCancel(e: Event): void { e.preventDefault(); this.closed.emit(); }
  protected onBackdrop(e: MouseEvent): void { if (e.target === this.dialogRef().nativeElement) this.closed.emit(); }
}
