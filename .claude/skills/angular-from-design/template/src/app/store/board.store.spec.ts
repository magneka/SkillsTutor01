import { TestBed } from '@angular/core/testing';
import { BoardStore, applyMove, lanesFor, type BoardCard } from './board.store';

const cards = (): BoardCard[] => [
  { id: 'A', status: 'todo', type: 'task', assignee: 'Øyvind', priority: 'low' },
  { id: 'B', status: 'todo', type: 'bug', assignee: 'Anne', priority: 'highest' },
  { id: 'C', status: 'done', type: 'story', priority: 'medium' },
];

describe('board store', () => {
  it('orders lanes by locale, with "none" last, and priorities from highest to low', () => {
    expect(lanesFor(cards(), 'assignee', 'nb')).toEqual(['Anne', 'Øyvind', '']);
    expect(lanesFor(cards(), 'priority')).toEqual(['highest', 'medium', 'low']);
    expect(lanesFor(cards(), '')).toEqual(['']);
  });

  it('moves a card to another column and lane, before a given card', () => {
    const c = cards();
    applyMove(c, { id: 'C', status: 'todo', lane: 'Anne', groupBy: 'assignee', beforeId: 'B' });
    expect(c.map((x) => x.id)).toEqual(['A', 'C', 'B']);
    expect(c[1]).toMatchObject({ status: 'todo', assignee: 'Anne' });
  });

  it('clears the grouped field when dropped in the "none" lane and appends without beforeId', () => {
    const c = cards();
    applyMove(c, { id: 'B', status: 'done', lane: '', groupBy: 'priority' });
    expect(c.map((x) => x.id)).toEqual(['A', 'C', 'B']);
    expect(c[2].priority).toBeUndefined();
  });

  it('moves, restores, regroups and collapses', () => {
    const s = TestBed.inject(BoardStore);
    const before = s.cards();
    s.moveCard({ id: 'DS-101', status: 'done' });
    expect(s.cards().find((c) => c.id === 'DS-101')?.status).toBe('done');
    expect(before.find((c) => c.id === 'DS-101')?.status).toBe('todo'); // the old list is untouched
    s.restoreCards(before);
    expect(s.cards().find((c) => c.id === 'DS-101')?.status).toBe('todo');
    s.toggleLane('Ada Lovelace');
    expect(s.collapsed()).toEqual(['Ada Lovelace']);
    s.setGroupBy('epic');
    expect({ groupBy: s.groupBy(), collapsed: s.collapsed() }).toEqual({ groupBy: 'epic', collapsed: [] });
  });
});
