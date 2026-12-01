import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface UiState { overlay: { visible: boolean; text: string } }

const initialState: UiState = { overlay: { visible: false, text: '' } };

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    showOverlay(state, action: PayloadAction<string>) { state.overlay = { visible: true, text: action.payload }; },
    hideOverlay(state) { state.overlay.visible = false; },
  },
});

export const { showOverlay, hideOverlay } = uiSlice.actions;
export default uiSlice.reducer;
