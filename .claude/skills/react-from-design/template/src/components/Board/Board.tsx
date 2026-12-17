import { useEffect, useId, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../Icon/Icon';
import { Modal } from '../Modal/Modal';
import { applyMove, laneOf, lanesFor, type BoardCard, type BoardColumn, type GroupBy, type IssueType, type Priority } from './boardModel';
import './Board.css';

export interface BoardMove { id: string; status: string; lane?: string; beforeId?: string }
export interface BoardProps {
  columns: BoardColumn[];
  /** Cards in display order. `title` is shown as is. */
  cards: BoardCard[];
  groupBy: GroupBy;
  /** Lane values that are collapsed. */
  collapsed: string[];
  filter: string;
  locale?: string;
  onMove: (m: BoardMove) => void;
  /** Put back the cards as they were before a keyboard move (Esc). */
  onRestore: (cards: BoardCard[]) => void;
  onGroupBy: (g: GroupBy) => void;
  onToggleLane: (lane: string) => void;
  onCollapse: (lanes: string[]) => void;
  onFilter: (s: string) => void;
  /** Display name for an epic value (epics can be keys). Defaults to the value. */
  epicName?: (epic: string) => string;
}

const TYPE_ICON: Record<IssueType, IconName> = { story: 'bookmark', bug: 'bug', task: 'check' };
const PRIO_ICON: Record<Priority, IconName> = { highest: 'chevrons', high: 'chevron', medium: 'equal', low: 'chevron' };
const TONES = ['primary', 'accent', 'extra1', 'extra2', 'secondary'];
const tone = (s: string) => TONES[[...s].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TONES.length];
const cellKey = (lane: string, col: string) => `${lane}\u0000${col}`;

/**
 * Task board with swimlanes: status columns with WIP limits, lanes grouped by assignee, epic or priority.
 * Drag and drop between columns and lanes; keyboard: arrows move focus, Space picks up / drops, arrows move, Esc cancels,
 * Enter or click opens the card (with move buttons for touch). Controlled: state lives in the caller (the board slice).
 */
export function Board({ columns, cards, groupBy, collapsed, filter, locale, onMove, onRestore, onGroupBy, onToggleLane, onCollapse, onFilter, epicName = (e) => e }: BoardProps) {
  const { t } = useTranslation();
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const [grabbed, setGrabbed] = useState<string | null>(null);
  const snapshot = useRef<BoardCard[] | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);

  const term = filter.trim().toLowerCase();
  const match = (c: BoardCard) => !term || [c.id, c.title, c.epic && epicName(c.epic), c.assignee, ...(c.labels ?? [])].some((v) => String(v ?? '').toLowerCase().includes(term));
  const allLanes = useMemo(() => lanesFor(cards, groupBy, locale), [cards, groupBy, locale]);
  const shown = cards.filter(match);
  const lanes = allLanes.filter((v) => !term || shown.some((c) => laneOf(c, groupBy) === v));
  const ids = (lane: string, col: string) => shown.filter((c) => laneOf(c, groupBy) === lane && c.status === col).map((c) => c.id);
  const openLanes = lanes.filter((v) => !collapsed.includes(v));

  const laneLabel = (v: string) => !groupBy ? t('board.allIssues') : v ? (groupBy === 'priority' ? t(`board.priority.${v}`) : groupBy === 'epic' ? epicName(v) : v)
    : t(groupBy === 'assignee' ? 'board.unassigned' : groupBy === 'epic' ? 'board.noEpic' : 'board.noPriority');
  const colLabel = (k: string) => columns.find((c) => c.key === k)?.label ?? k;
  const where = (list: BoardCard[], id: string) => {
    const c = list.find((x) => x.id === id)!; const lane = laneOf(c, groupBy), inCell = list.filter((x) => laneOf(x, groupBy) === lane && x.status === c.status && match(x)).map((x) => x.id);
    return t('board.position', { col: colLabel(c.status), lane: groupBy ? `, ${laneLabel(lane)}` : '', n: inCell.indexOf(id) + 1, total: inCell.length });
  };
  const doMove = (m: BoardMove, msg: 'moved' | null) => {
    const next = cards.map((c) => ({ ...c })); applyMove(next, { ...m, groupBy });
    onMove(m); setFocusId(m.id);
    setAnnounce(msg ? t(`board.${msg}`, { id: m.id, where: where(next, m.id) }) : where(next, m.id));
  };

  useEffect(() => {
    if (!focusId) return;
    root.current?.querySelector<HTMLElement>(`.board-card[data-id="${CSS.escape(focusId)}"]`)?.focus();
    setFocusId(null);
  }, [focusId, cards]);

  const onKey = (e: KeyboardEvent<HTMLLIElement>, c: BoardCard) => {
    const k = e.key, lane = laneOf(c, groupBy), ci = columns.findIndex((x) => x.key === c.status);
    const here = ids(lane, c.status), idx = here.indexOf(c.id), li = openLanes.indexOf(lane);
    if (k === 'Tab' && grabbed) { setGrabbed(null); snapshot.current = null; setAnnounce(t('board.dropped', { id: c.id, where: where(cards, c.id) })); return; }
    if (!k.startsWith('Arrow') && k !== ' ' && k !== 'Enter' && k !== 'Escape') return;
    e.preventDefault();
    if (!grabbed) {
      if (k === ' ') { setGrabbed(c.id); snapshot.current = cards.map((x) => ({ ...x })); setAnnounce(t('board.pickedUp', { id: c.id, where: where(cards, c.id) })); }
      else if (k === 'Enter') setOpen(c.id);
      else if (k === 'ArrowUp' || k === 'ArrowDown') { // previous / next card in this column, across open lanes
        const col = openLanes.flatMap((v) => ids(v, c.status)), n = col[col.indexOf(c.id) + (k === 'ArrowUp' ? -1 : 1)];
        if (n) setFocusId(n);
      } else if (k === 'ArrowLeft' || k === 'ArrowRight') { // nearest card in the next non-empty column of this lane
        const d = k === 'ArrowLeft' ? -1 : 1;
        for (let i = ci + d; i >= 0 && i < columns.length; i += d) { const o = ids(lane, columns[i].key); if (o.length) { setFocusId(o[Math.min(idx, o.length - 1)]); break; } }
      }
      return;
    }
    if (k === ' ' || k === 'Enter') { setGrabbed(null); snapshot.current = null; setAnnounce(t('board.dropped', { id: c.id, where: where(cards, c.id) })); return; }
    if (k === 'Escape') { const s = snapshot.current; setGrabbed(null); snapshot.current = null; if (s) { onRestore(s); setFocusId(c.id); setAnnounce(t('board.cancelled', { where: where(s, c.id) })); } return; }
    const others = (l: string, col: string) => ids(l, col).filter((x) => x !== c.id);
    let m: BoardMove | null = null;
    if (k === 'ArrowLeft' && ci > 0) m = { id: c.id, status: columns[ci - 1].key, lane, beforeId: others(lane, columns[ci - 1].key)[idx] };
    if (k === 'ArrowRight' && ci < columns.length - 1) m = { id: c.id, status: columns[ci + 1].key, lane, beforeId: others(lane, columns[ci + 1].key)[idx] };
    if (k === 'ArrowUp') m = idx > 0 ? { id: c.id, status: c.status, lane, beforeId: here[idx - 1] } : li > 0 ? { id: c.id, status: c.status, lane: openLanes[li - 1] } : null;
    if (k === 'ArrowDown') m = idx < here.length - 1 ? { id: c.id, status: c.status, lane, beforeId: others(lane, c.status)[idx + 1] }
      : li >= 0 && li < openLanes.length - 1 ? { id: c.id, status: c.status, lane: openLanes[li + 1], beforeId: ids(openLanes[li + 1], c.status)[0] } : null;
    if (m) doMove(m, null);
  };

  const onDrop = (e: DragEvent<HTMLUListElement>, lane: string, col: string) => {
    if (!drag) return; e.preventDefault();
    const before = [...e.currentTarget.querySelectorAll<HTMLElement>('.board-card')].find((x) => x.dataset.id !== drag && e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2);
    doMove({ id: drag, status: col, lane, beforeId: before?.dataset.id }, 'moved'); setDrag(null); setOver(null);
  };

  const avatar = (n?: string) => n
    ? <span className="avatar" style={{ '--av': `var(--${tone(n)})`, '--avf': `var(--${tone(n)}-fg)` } as React.CSSProperties} title={n}><span aria-hidden="true">{n.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span><span className="sr-only">{t('board.assignee', { name: n })}</span></span>
    : <span className="avatar avatar-empty" title={t('board.unassigned')}><Icon name="user" /><span className="sr-only">{t('board.unassigned')}</span></span>;
  const prio = (p?: string) => p ? <span className={`priority priority-${p}`} title={t('board.priorityOf', { p: t(`board.priority.${p}`) })}><Icon name={PRIO_ICON[p as Priority] ?? 'equal'} /><span className="sr-only">{t('board.priorityOf', { p: t(`board.priority.${p}`) })}</span></span> : null;
  const laneLead = (v: string) => groupBy === 'assignee' ? avatar(v || undefined) : groupBy === 'priority' ? prio(v) : v ? <span className="epic-dot" style={{ '--e': `var(--${tone(v)})` } as React.CSSProperties} /> : null;
  const counts = columns.map((col) => cards.filter((c) => c.status === col.key).length);
  const allCollapsed = !!groupBy && allLanes.every((v) => collapsed.includes(v));
  const openCard = cards.find((c) => c.id === open);

  return (
    <div className="board" ref={root}>
      <div className="board-toolbar">
        <input type="search" placeholder={t('board.filter')} aria-label={t('board.filter')} value={filter} onChange={(e) => onFilter(e.target.value)} />
        <label>{t('board.groupBy')} <select value={groupBy} onChange={(e) => onGroupBy(e.target.value as GroupBy)}>
          {(['assignee', 'epic', 'priority', ''] as GroupBy[]).map((g) => <option key={g} value={g}>{t(`board.group.${g || 'none'}`)}</option>)}
        </select></label>
        <button type="button" className="btn btn-ghost btn-sm" disabled={!groupBy} onClick={() => onCollapse(allCollapsed ? [] : allLanes)}>{t(allCollapsed ? 'board.expandAll' : 'board.collapseAll')}</button>
        <span className="badge badge-neutral">{t('board.issues', { count: shown.length })}</span>
      </div>
      <div className="board-scroll">
        <div className="board-inner" style={{ '--cols': columns.length } as React.CSSProperties}>
          <div className="board-row board-head">
            {columns.map((col, i) => { const overLimit = !!col.limit && counts[i] > col.limit; return (
              <div key={col.key} className={`board-col-head${overLimit ? ' is-over-limit' : ''}`}><span>{col.label}</span>
                <span className="board-count">{counts[i]}{col.limit ? <small> / {t('board.max', { n: col.limit })}</small> : null}{overLimit && <span className="sr-only">{t('board.overLimit')}</span>}</span></div>); })}
          </div>
          {lanes.map((v, li) => {
            const isOpen = !collapsed.includes(v), rowId = `${uid}-l${li}`, n = shown.filter((c) => laneOf(c, groupBy) === v).length;
            return (
              <section key={v || '\u0000'} className="board-lane" aria-label={laneLabel(v)}>
                {groupBy && <h3 className="board-lane-head"><button type="button" aria-expanded={isOpen} aria-controls={rowId} onClick={() => onToggleLane(v)}>
                  <Icon name="chevron" />{laneLead(v)}<span className="board-lane-name">{laneLabel(v)}</span><span className="board-lane-count">{t('board.issues', { count: n })}</span></button></h3>}
                <div className="board-row" id={rowId} hidden={!isOpen}>
                  {columns.map((col, ci) => (
                    <ul key={col.key} className={`board-cell${over === cellKey(v, col.key) ? ' drop-target' : ''}`} aria-label={`${laneLabel(v)}, ${col.label}`}
                      onDragOver={(e) => { if (!drag) return; e.preventDefault(); setOver(cellKey(v, col.key)); }} onDrop={(e) => onDrop(e, v, col.key)}>
                      {shown.filter((c) => laneOf(c, groupBy) === v && c.status === col.key).map((c) => (
                        <li key={c.id} data-id={c.id} tabIndex={0} draggable aria-describedby={`${uid}-help`}
                          className={['board-card', ci === columns.length - 1 && 'is-done', grabbed === c.id && 'is-grabbed', drag === c.id && 'is-dragging'].filter(Boolean).join(' ')}
                          onKeyDown={(e) => onKey(e, c)} onClick={() => { if (!grabbed) setOpen(c.id); }}
                          onDragStart={(e) => { e.dataTransfer.setData('text/plain', c.id); e.dataTransfer.effectAllowed = 'move'; setDrag(c.id); }}
                          onDragEnd={() => { setDrag(null); setOver(null); }}>
                          <p className="board-card-title">{c.title}</p>
                          {(c.epic || !!c.labels?.length) && <div className="board-card-tags">
                            {c.epic && <span className="epic-tag" style={{ '--e': `var(--${tone(c.epic)})` } as React.CSSProperties}><span className="sr-only">{t('board.epic')}: </span>{epicName(c.epic)}</span>}
                            {c.labels?.map((l) => <span key={l} className="badge badge-neutral">{l}</span>)}
                          </div>}
                          <div className="board-card-meta">
                            <span className={`issue-type type-${c.type}`} title={t(`board.type.${c.type}`)}><Icon name={TYPE_ICON[c.type] ?? 'check'} /><span className="sr-only">{t(`board.type.${c.type}`)}</span></span>
                            <span className="board-key">{c.id}</span><span className="board-spacer" />
                            {c.points != null && <span className="board-points" title={t('board.points')}><span className="sr-only">{t('board.points')}: </span>{c.points}</span>}
                            {prio(c.priority)}{avatar(c.assignee)}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>
              </section>
            );
          })}
          {!shown.length && <p className="board-empty text-muted">{t('board.noMatch')}</p>}
        </div>
      </div>
      <p className="sr-only" id={`${uid}-help`}>{t('board.help')}</p>
      <div className="sr-only" aria-live="assertive">{announce}</div>
      <Modal open={!!openCard} title={openCard ? `${openCard.id}: ${openCard.title}` : ''} onClose={() => { setOpen(null); if (openCard) setFocusId(openCard.id); }}
        footer={openCard && <>
          <span className="board-move-label">{t('board.moveTo')}</span>
          {columns.filter((col) => col.key !== openCard.status).map((col) => (
            <button key={col.key} type="button" className="btn btn-outline btn-sm" onClick={() => { setOpen(null); doMove({ id: openCard.id, status: col.key, lane: laneOf(openCard, groupBy) }, 'moved'); }}>{col.label}</button>
          ))}
        </>}>
        {openCard && <dl className="board-details">
          <dt>{t('board.status')}</dt><dd>{colLabel(openCard.status)}</dd>
          <dt>{t('board.typeLabel')}</dt><dd>{t(`board.type.${openCard.type}`)}</dd>
          <dt>{t('board.group.assignee')}</dt><dd>{openCard.assignee ?? t('board.unassigned')}</dd>
          <dt>{t('board.epic')}</dt><dd>{openCard.epic ? epicName(openCard.epic) : t('board.none')}</dd>
          <dt>{t('board.group.priority')}</dt><dd>{openCard.priority ? t(`board.priority.${openCard.priority}`) : t('board.none')}</dd>
          <dt>{t('board.points')}</dt><dd>{openCard.points ?? '–'}</dd>
        </dl>}
      </Modal>
    </div>
  );
}
