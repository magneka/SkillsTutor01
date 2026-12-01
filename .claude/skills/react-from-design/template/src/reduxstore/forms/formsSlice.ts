import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type FormValues = Record<string, string | boolean | string[]>;

interface FormsState {
  /** What the user is typing, kept per form so it survives leaving and coming back. */
  drafts: Record<string, FormValues>;
  /** Last saved values per form. */
  saved: Record<string, FormValues>;
}

const initialState: FormsState = { drafts: {}, saved: {} };

const formsSlice = createSlice({
  name: 'forms',
  initialState,
  reducers: {
    updateDraft(state, action: PayloadAction<{ formId: string; values: FormValues }>) {
      state.drafts[action.payload.formId] = action.payload.values;
    },
    saveForm(state, action: PayloadAction<{ formId: string; values: FormValues }>) {
      state.saved[action.payload.formId] = action.payload.values;
      state.drafts[action.payload.formId] = action.payload.values;
    },
    /** Back to the initial values (reset button). */
    resetDraft(state, action: PayloadAction<string>) { delete state.drafts[action.payload]; },
    /** Throw away unsaved typing, back to the last saved values (cancel button). */
    discardDraft(state, action: PayloadAction<string>) {
      const saved = state.saved[action.payload];
      if (saved) state.drafts[action.payload] = saved; else delete state.drafts[action.payload];
    },
  },
});

export const { updateDraft, saveForm, resetDraft, discardDraft } = formsSlice.actions;
export default formsSlice.reducer;
