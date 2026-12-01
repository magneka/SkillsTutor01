import { Injectable, signal } from '@angular/core';

export type FormValues = Record<string, string | boolean | string[]>;

/**
 * Form drafts and saved values per form id.
 * Drafts survive leaving the page and coming back; cancel = back to last saved, reset = back to initial.
 */
@Injectable({ providedIn: 'root' })
export class FormsStore {
  /** What the user is typing, kept per form. */
  readonly drafts = signal<Record<string, FormValues>>({});
  /** Last saved values per form. */
  readonly saved = signal<Record<string, FormValues>>({});

  updateDraft(formId: string, values: FormValues): void { this.drafts.update((d) => ({ ...d, [formId]: values })); }
  save(formId: string, values: FormValues): void {
    this.saved.update((s) => ({ ...s, [formId]: { ...values } }));
    this.drafts.update((d) => ({ ...d, [formId]: { ...values } }));
  }
  /** Back to the initial values (reset button). */
  resetDraft(formId: string): void {
    this.drafts.update((d) => { const next = { ...d }; delete next[formId]; return next; });
  }
  /** Throw away unsaved typing, back to the last saved values (cancel button). */
  discardDraft(formId: string): void {
    const saved = this.saved()[formId];
    if (saved) this.drafts.update((d) => ({ ...d, [formId]: { ...saved } })); else this.resetDraft(formId);
  }
}
