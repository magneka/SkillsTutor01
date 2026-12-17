// Board model: types and pure helpers, shared by the Board component and the board slice.
export type IssueType = 'story' | 'bug' | 'task';
export type Priority = 'highest' | 'high' | 'medium' | 'low';
export type GroupBy = 'assignee' | 'epic' | 'priority' | '';
export interface BoardCard { id: string; status: string; type: IssueType; priority?: Priority; assignee?: string; epic?: string; points?: number; labels?: string[]; title?: string }
export interface BoardMove { id: string; status: string; lane?: string; beforeId?: string }
export interface BoardColumn { key: string; label: string; limit?: number }

export const PRIORITIES: Priority[] = ['highest', 'high', 'medium', 'low'];

/** The value a card has for the grouped field ('' = none: Unassigned, No epic, ...). */
export const laneOf = (c: BoardCard, groupBy: GroupBy): string => (groupBy ? String(c[groupBy] ?? '') : '');

/** Lane values in display order: priorities highest → low, otherwise sorted for the locale, "none" last. */
export function lanesFor(cards: BoardCard[], groupBy: GroupBy, locale?: string): string[] {
  const vals = [...new Set(cards.map((c) => laneOf(c, groupBy)))];
  if (groupBy === 'priority') return vals.sort((a, b) => (PRIORITIES.indexOf(a as Priority) + 1 || 9) - (PRIORITIES.indexOf(b as Priority) + 1 || 9));
  const coll = new Intl.Collator(locale);
  return vals.sort((a, b) => Number(!a) - Number(!b) || coll.compare(a, b));
}

/** Moves a card to a column and lane (changing the grouped field), before another card or last. Mutates (the board store passes a copy or its own state). */
export function applyMove(cards: BoardCard[], m: { id: string; status: string; lane?: string; groupBy: GroupBy; beforeId?: string }) {
  const i = cards.findIndex((c) => c.id === m.id); if (i < 0) return;
  const [c] = cards.splice(i, 1);
  c.status = m.status;
  if (m.groupBy && m.lane !== undefined && laneOf(c, m.groupBy) !== m.lane) {
    if (m.groupBy === 'priority') c.priority = (m.lane || undefined) as Priority | undefined; else c[m.groupBy] = m.lane || undefined;
  }
  const j = m.beforeId ? cards.findIndex((x) => x.id === m.beforeId) : -1;
  if (j < 0) cards.push(c); else cards.splice(j, 0, c);
}
