import { Component, signal } from '@angular/core';
import { Modal } from './modal';
import { ConfirmDialog } from './confirm-dialog';
import { setup } from '../../testing/setup';

@Component({
  imports: [Modal, ConfirmDialog],
  template: `
    <ds-modal class="m" [open]="open()" heading="Edit" [footer]="f" (closed)="open.set(false)"><p>Body</p></ds-modal>
    <ng-template #f><button class="save">Save</button></ng-template>
    <ds-confirm-dialog class="c" [open]="confirm()" kind="danger" heading="Delete?" message="Sure?" confirmLabel="Delete" (confirmed)="log.push('yes')" (cancelled)="log.push('no')" />
    <ds-confirm-dialog class="a" [open]="true" alert heading="Note" message="Done" (confirmed)="log.push('ok')" (cancelled)="log.push('esc')" />`,
})
class Host { open = signal(false); confirm = signal(true); log: string[] = []; }

describe('Modal', () => {
  it('opens as a dialog and closes from the close button', async () => {
    const { $, cmp, stable, click } = await setup(Host);
    const d = $<HTMLDialogElement>('ds-modal.m dialog');
    expect(d.open).toBe(false);
    cmp.open.set(true); await stable();
    expect(d.open).toBe(true);
    expect(d.getAttribute('aria-label')).toBe('Edit');
    expect(d.querySelector('.modal-body')?.textContent).toContain('Body');
    expect(d.querySelector('.modal-footer .save')).not.toBeNull();
    await click(d.querySelector('.modal-header button'));
    expect(cmp.open()).toBe(false);
    expect(d.open).toBe(false);
  });
  it('confirms and cancels', async () => {
    const { $$, cmp, click } = await setup(Host);
    const buttons = $$('ds-confirm-dialog.c .modal-footer button');
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Avbryt', 'Delete']);
    expect(buttons[1].classList).toContain('btn-danger');
    await click(buttons[1]); await click(buttons[0]);
    expect(cmp.log).toEqual(['yes', 'no']);
  });
  it('shows a single button in alert mode', async () => {
    const { $$, cmp, click } = await setup(Host);
    const buttons = $$('ds-confirm-dialog.a .modal-footer button');
    expect(buttons.length).toBe(1);
    await click(buttons[0]);
    expect(cmp.log).toEqual(['ok']);
  });
});
