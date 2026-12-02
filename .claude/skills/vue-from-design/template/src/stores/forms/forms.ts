import { defineStore } from 'pinia';

export type FormValues = Record<string, string | boolean | string[]>;

/** Form drafts (what the user is typing, kept per form so it survives leaving and coming back) and last saved values. */
export const useFormsStore = defineStore('forms', {
  state: () => ({ drafts: {} as Record<string, FormValues>, saved: {} as Record<string, FormValues> }),
  actions: {
    updateDraft(formId: string, values: FormValues) { this.drafts[formId] = values; },
    saveForm(formId: string, values: FormValues) { this.saved[formId] = values; this.drafts[formId] = values; },
    /** Back to the initial values (reset button). */
    resetDraft(formId: string) { delete this.drafts[formId]; },
    /** Throw away unsaved typing, back to the last saved values (cancel button). */
    discardDraft(formId: string) {
      const saved = this.saved[formId];
      if (saved) this.drafts[formId] = saved; else delete this.drafts[formId];
    },
  },
});
