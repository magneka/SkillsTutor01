export type FormValues = Record<string, string | boolean | string[]>;

/**
 * Form drafts and saved values per form id.
 * Drafts survive leaving the page and coming back; cancel = back to last saved, reset = back to initial.
 */
class FormsStore {
  /** What the user is typing, kept per form. */
  drafts = $state<Record<string, FormValues>>({});
  /** Last saved values per form. */
  saved = $state<Record<string, FormValues>>({});

  updateDraft(formId: string, values: FormValues) { this.drafts[formId] = values; }
  save(formId: string, values: FormValues) {
    const copy = $state.snapshot(values) as FormValues;
    this.saved[formId] = copy;
    this.drafts[formId] = { ...copy };
  }
  /** Back to the initial values (reset button). */
  resetDraft(formId: string) { delete this.drafts[formId]; }
  /** Throw away unsaved typing, back to the last saved values (cancel button). */
  discardDraft(formId: string) {
    const saved = this.saved[formId];
    if (saved) this.drafts[formId] = { ...$state.snapshot(saved) as FormValues }; else delete this.drafts[formId];
  }
}

export const forms = new FormsStore();
