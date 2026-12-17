import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { DEMO_CARDS } from './demoCards';
import { applyMove, type BoardCard, type GroupBy } from '../../components/Board/boardModel';
export * from '../../components/Board/boardModel';

interface BoardState { cards: BoardCard[]; groupBy: GroupBy; collapsed: string[]; filter: string }
const initialState: BoardState = { cards: DEMO_CARDS, groupBy: 'assignee', collapsed: [], filter: '' };

const boardSlice = createSlice({
  name: 'board',
  initialState,
  reducers: {
    moveCard(state, action: PayloadAction<{ id: string; status: string; lane?: string; beforeId?: string }>) { applyMove(state.cards, { ...action.payload, groupBy: state.groupBy }); },
    /** Put the cards back (Esc while moving with the keyboard). */
    restoreCards(state, action: PayloadAction<BoardCard[]>) { state.cards = action.payload; },
    setGroupBy(state, action: PayloadAction<GroupBy>) { state.groupBy = action.payload; state.collapsed = []; },
    toggleLane(state, action: PayloadAction<string>) {
      const v = action.payload; state.collapsed = state.collapsed.includes(v) ? state.collapsed.filter((x) => x !== v) : [...state.collapsed, v];
    },
    setCollapsed(state, action: PayloadAction<string[]>) { state.collapsed = action.payload; },
    setBoardFilter(state, action: PayloadAction<string>) { state.filter = action.payload; },
  },
});

export const { moveCard, restoreCards, setGroupBy, toggleLane, setCollapsed, setBoardFilter } = boardSlice.actions;
export default boardSlice.reducer;
