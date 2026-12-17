import { configureStore } from '@reduxjs/toolkit';
import languageReducer from './language/languageSlice';
import uiReducer from './ui/uiSlice';
import formsReducer from './forms/formsSlice';
import tableReducer from './table/tableSlice';
import boardReducer from './board/boardSlice';

export const makeStore = () => configureStore({
  reducer: { language: languageReducer, ui: uiReducer, forms: formsReducer, table: tableReducer, board: boardReducer },
  // 10 000+ demo rows: skip the dev-only deep checks on that slice for speed
  middleware: (gDM) => gDM({ immutableCheck: { ignoredPaths: ['table.rows'] }, serializableCheck: { ignoredPaths: ['table.rows'], ignoredActions: ['table/fetchRows/fulfilled'] } }),
});

export const store = makeStore();
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
