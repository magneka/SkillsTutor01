import type { BoardCard } from '../../components/Board/boardModel';

/** Demo issues. Titles come from the page's language files (pages/Board/*.json → cards.<id>), epics are keys (epics.<key>). */
export const DEMO_CARDS: BoardCard[] = ([
  ['DS-101', 'todo', 'story', 'high', 'Ada Lovelace', 'checkout', 5, ['ux']],
  ['DS-102', 'progress', 'bug', 'highest', 'Ada Lovelace', 'checkout', 3],
  ['DS-103', 'review', 'task', 'medium', 'Ada Lovelace', 'checkout', 2],
  ['DS-104', 'progress', 'story', 'medium', 'Alan Turing', 'onboarding', 3, ['email']],
  ['DS-105', 'todo', 'bug', 'high', 'Alan Turing', 'onboarding', 1],
  ['DS-106', 'done', 'story', 'low', 'Alan Turing', 'onboarding', 8],
  ['DS-107', 'progress', 'story', 'high', 'Grace Hopper', 'search', 5, ['i18n']],
  ['DS-108', 'progress', 'task', 'medium', 'Grace Hopper', 'search', 3],
  ['DS-109', 'done', 'bug', 'medium', 'Grace Hopper', 'search', 1],
  ['DS-110', 'todo', 'task', 'low', undefined, undefined, 2, ['tech debt']],
  ['DS-111', 'todo', 'story', 'medium', undefined, 'search', 5],
  ['DS-112', 'review', 'task', 'high', 'Margaret Hamilton', 'checkout', 3, ['a11y']],
] as const).map(([id, status, type, priority, assignee, epic, points, labels]) => ({ id, status, type, priority, assignee, epic, points, labels: labels ? [...labels] : undefined }));
