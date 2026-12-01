import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { config, LOCALES, type Language } from '../../theme/config';

interface LanguageState { language: Language }

const initialState: LanguageState = { language: config.i18n.defaultLanguage };

const languageSlice = createSlice({
  name: 'language',
  initialState,
  reducers: {
    setLanguage(state, action: PayloadAction<Language>) { state.language = action.payload; },
  },
  selectors: {
    selectLanguage: (s) => s.language,
    selectLocale: (s) => LOCALES[s.language],
  },
});

export const { setLanguage } = languageSlice.actions;
export const { selectLanguage, selectLocale } = languageSlice.selectors;
export default languageSlice.reducer;
