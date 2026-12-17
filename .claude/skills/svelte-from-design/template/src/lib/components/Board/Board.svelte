<script module lang="ts">
  import type { IconName } from '../Icon/icons';
  import type { IssueType, Priority } from './boardModel';

  const TYPE_ICON: Record<IssueType, IconName> = { story: 'bookmark', bug: 'bug', task: 'check' };
  const PRIO_ICON: Record<Priority, IconName> = { highest: 'chevrons', high: 'chevron', medium: 'equal', low: 'chevron' };
  const TONES = ['primary', 'accent', 'extra1', 'extra2', 'secondary'];
  const tone = (s: string) => TONES[[...s].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TONES.length];
  const cellKey = (lane: string, col: string) => `${lane}\u0000${col}`;
  const GROUPS = ['assignee', 'epic', 'priority', ''] as const;
</script>

<script lang="ts">
  import { tick } from 'svelte';
  import { t } from '../../i18n/i18n.svelte';
  import Icon from '../Icon/Icon.svelte';
  import Modal from '../Modal/Modal.svelte';
  import { applyMove, laneOf, lanesFor, type BoardCard, type BoardColumn, type BoardMove, type GroupBy } from './boardModel';
  import './Board.css';

  interface Props {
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

  /**
   * Task board with swimlanes: status columns with WIP limits, lanes grouped by assignee, epic or priority.
   * Drag and drop between columns and lanes; keyboard: arrows move focus, Space picks up / drops, arrows move, Esc cancels,
   * Enter or click opens the card (with move buttons for touch). Controlled: state lives in the caller (the board store).
   */
  let { columns, cards, groupBy, collapsed, filter, locale, onMove, onRestore, onGroupBy, onToggleLane, onCollapse, onFilter, epicName = (e) => e }: Props = $props();
  const auto = $props.id();
  const uid = auto.replace(/:/g, '');
  let root = $state<HTMLDivElement>();
  let grabbed = $state<string | null>(null);
  let snapshot: BoardCard[] | null = null;
  let announce = $state('');
  let open = $state<string | null>(null);
  let drag = $state<string | null>(null);
  let over = $state<string | null>(null);

  const term = $derived(filter.trim().toLowerCase());
  const match = (c: BoardCard) => !term || [c.id, c.title, c.epic && epicName(c.epic), c.assignee, ...(c.labels ?? [])].some((v) => String(v ?? '').toLowerCase().includes(term));
  const allLanes = $derived(lanesFor(cards, groupBy, locale));
  const shown = $derived(cards.filter(match));
  const lanes = $derived(allLanes.filter((v) => !term || shown.some((c) => laneOf(c, groupBy) === v)));
  const ids = (lane: string, col: string) => shown.filter((c) => laneOf(c, groupBy) === lane && c.status === col).map((c) => c.id);
  const openLanes = $derived(lanes.filter((v) => !collapsed.includes(v)));
  const counts = $derived(columns.map((col) => cards.filter((c) => c.status === col.key).length));
  const allCollapsed = $derived(!!groupBy && allLanes.every((v) => collapsed.includes(v)));
  const openCard = $derived(cards.find((c) => c.id === open));

  const laneLabel = (v: string) => !groupBy ? t('board.allIssues') : v ? (groupBy === 'priority' ? t(`board.priority.${v}`) : groupBy === 'epic' ? epicName(v) : v)
    : t(groupBy === 'assignee' ? 'board.unassigned' : groupBy === 'epic' ? 'board.noEpic' : 'board.noPriority');
  const colLabel = (k: string) => columns.find((c) => c.key === k)?.label ?? k;
  const where = (list: BoardCard[], id: string) => {
    const c = list.find((x) => x.id === id)!; const lane = laneOf(c, groupBy), inCell = list.filter((x) => laneOf(x, groupBy) === lane && x.status === c.status && match(x)).map((x) => x.id);
    return t('board.position', { col: colLabel(c.status), lane: groupBy ? `, ${laneLabel(lane)}` : '', n: inCell.indexOf(id) + 1, total: inCell.length });
  };
  /** Focus a card after the DOM has updated (a moved card is a new element in another cell). */
  const focusCard = async (id: string) => { await tick(); root?.querySelector<HTMLElement>(`.board-card[data-id="${CSS.escape(id)}"]`)?.focus(); };
  const doMove = (m: BoardMove, msg: 'moved' | null) => {
    const next = cards.map((c) => ({ ...c })); applyMove(next, { ...m, groupBy });
    onMove(m); void focusCard(m.id);
    announce = msg ? t(`board.${msg}`, { id: m.id, where: where(next, m.id) }) : where(next, m.id);
  };
  const drop = (c: BoardCard) => { grabbed = null; snapshot = null; announce = t('board.dropped', { id: c.id, where: where(cards, c.id) }); };

  function onKey(e: KeyboardEvent, c: BoardCard) {
    const k = e.key, lane = laneOf(c, groupBy), ci = columns.findIndex((x) => x.key === c.status);
    const here = ids(lane, c.status), idx = here.indexOf(c.id), li = openLanes.indexOf(lane);
    if (k === 'Tab' && grabbed) { drop(c); return; }
    if (!k.startsWith('Arrow') && k !== ' ' && k !== 'Enter' && k !== 'Escape') return;
    e.preventDefault();
    if (!grabbed) {
      if (k === ' ') { grabbed = c.id; snapshot = cards.map((x) => ({ ...x })); announce = t('board.pickedUp', { id: c.id, where: where(cards, c.id) }); }
      else if (k === 'Enter') open = c.id;
      else if (k === 'ArrowUp' || k === 'ArrowDown') { // previous / next card in this column, across open lanes
        const col = openLanes.flatMap((v) => ids(v, c.status)), n = col[col.indexOf(c.id) + (k === 'ArrowUp' ? -1 : 1)];
        if (n) void focusCard(n);
      } else if (k === 'ArrowLeft' || k === 'ArrowRight') { // nearest card in the next non-empty column of this lane
        const d = k === 'ArrowLeft' ? -1 : 1;
        for (let i = ci + d; i >= 0 && i < columns.length; i += d) { const o = ids(lane, columns[i].key); if (o.length) { void focusCard(o[Math.min(idx, o.length - 1)]); break; } }
      }
      return;
    }
    if (k === ' ' || k === 'Enter') { drop(c); return; }
    if (k === 'Escape') {
      const s = snapshot; grabbed = null; snapshot = null;
      if (s) { onRestore(s); void focusCard(c.id); announce = t('board.cancelled', { where: where(s, c.id) }); }
      return;
    }
    const others = (l: string, col: string) => ids(l, col).filter((x) => x !== c.id);
    let m: BoardMove | null = null;
    if (k === 'ArrowLeft' && ci > 0) m = { id: c.id, status: columns[ci - 1].key, lane, beforeId: others(lane, columns[ci - 1].key)[idx] };
    if (k === 'ArrowRight' && ci < columns.length - 1) m = { id: c.id, status: columns[ci + 1].key, lane, beforeId: others(lane, columns[ci + 1].key)[idx] };
    if (k === 'ArrowUp') m = idx > 0 ? { id: c.id, status: c.status, lane, beforeId: here[idx - 1] } : li > 0 ? { id: c.id, status: c.status, lane: openLanes[li - 1] } : null;
    if (k === 'ArrowDown') m = idx < here.length - 1 ? { id: c.id, status: c.status, lane, beforeId: others(lane, c.status)[idx + 1] }
      : li >= 0 && li < openLanes.length - 1 ? { id: c.id, status: c.status, lane: openLanes[li + 1], beforeId: ids(openLanes[li + 1], c.status)[0] } : null;
    if (m) doMove(m, null);
  }

  function onDrop(e: DragEvent, lane: string, col: string) {
    if (!drag) return; e.preventDefault();
    const cell = e.currentTarget as HTMLElement;
    const before = [...cell.querySelectorAll<HTMLElement>('.board-card')].find((x) => x.dataset.id !== drag && e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2);
    doMove({ id: drag, status: col, lane, beforeId: before?.dataset.id }, 'moved'); drag = null; over = null;
  }
  /** Dialog "Move to" button (touch alternative to drag and drop). */
  function moveOpenTo(status: string) {
    const c = openCard; if (!c) return;
    open = null; doMove({ id: c.id, status, lane: laneOf(c, groupBy) }, 'moved');
  }
  function closeCard() { const c = openCard; open = null; if (c) void focusCard(c.id); }
</script>

{#snippet avatar(n?: string)}
  {#if n}
    <span class="avatar" style:--av="var(--{tone(n)})" style:--avf="var(--{tone(n)}-fg)" title={n}><span aria-hidden="true">{n.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span><span class="sr-only">{t('board.assignee', { name: n })}</span></span>
  {:else}
    <span class="avatar avatar-empty" title={t('board.unassigned')}><Icon name="user" /><span class="sr-only">{t('board.unassigned')}</span></span>
  {/if}
{/snippet}

{#snippet prio(p?: string)}
  {#if p}
    {@const label = t('board.priorityOf', { p: t(`board.priority.${p}`) })}
    <span class="priority priority-{p}" title={label}><Icon name={PRIO_ICON[p as Priority] ?? 'equal'} /><span class="sr-only">{label}</span></span>
  {/if}
{/snippet}

{#snippet laneLead(v: string)}
  {#if groupBy === 'assignee'}{@render avatar(v || undefined)}
  {:else if groupBy === 'priority'}{@render prio(v)}
  {:else if v}<span class="epic-dot" style:--e="var(--{tone(v)})"></span>{/if}
{/snippet}

{#snippet moveButtons()}
  {#if openCard}
    {@const c = openCard}
    <span class="board-move-label">{t('board.moveTo')}</span>
    {#each columns.filter((col) => col.key !== c.status) as col (col.key)}
      <button type="button" class="btn btn-outline btn-sm" onclick={() => moveOpenTo(col.key)}>{col.label}</button>
    {/each}
  {/if}
{/snippet}

<div class="board" bind:this={root}>
  <div class="board-toolbar">
    <input type="search" placeholder={t('board.filter')} aria-label={t('board.filter')} value={filter} oninput={(e) => onFilter(e.currentTarget.value)} />
    <label>{t('board.groupBy')} <select value={groupBy} onchange={(e) => onGroupBy(e.currentTarget.value as GroupBy)}>
      {#each GROUPS as g (g)}<option value={g}>{t(`board.group.${g || 'none'}`)}</option>{/each}
    </select></label>
    <button type="button" class="btn btn-ghost btn-sm" disabled={!groupBy} onclick={() => onCollapse(allCollapsed ? [] : allLanes)}>{t(allCollapsed ? 'board.expandAll' : 'board.collapseAll')}</button>
    <span class="badge badge-neutral">{t('board.issues', { count: shown.length })}</span>
  </div>
  <div class="board-scroll">
    <div class="board-inner" style:--cols={columns.length}>
      <div class="board-row board-head">
        {#each columns as col, i (col.key)}
          {@const overLimit = !!col.limit && counts[i] > col.limit}
          <div class={['board-col-head', overLimit && 'is-over-limit']}><span>{col.label}</span>
            <span class="board-count">{counts[i]}{#if col.limit}<small>{` / ${t('board.max', { n: col.limit })}`}</small>{/if}{#if overLimit}<span class="sr-only">{t('board.overLimit')}</span>{/if}</span></div>
        {/each}
      </div>
      {#each lanes as v, li (v || '\u0000')}
        {@const isOpen = !collapsed.includes(v)}
        {@const rowId = `${uid}-l${li}`}
        {@const n = shown.filter((c) => laneOf(c, groupBy) === v).length}
        <section class="board-lane" aria-label={laneLabel(v)}>
          {#if groupBy}<h3 class="board-lane-head"><button type="button" aria-expanded={isOpen} aria-controls={rowId} onclick={() => onToggleLane(v)}>
            <Icon name="chevron" />{@render laneLead(v)}<span class="board-lane-name">{laneLabel(v)}</span><span class="board-lane-count">{t('board.issues', { count: n })}</span></button></h3>{/if}
          <div class="board-row" id={rowId} hidden={!isOpen}>
            {#each columns as col, ci (col.key)}
              <ul class={['board-cell', over === cellKey(v, col.key) && 'drop-target']} aria-label="{laneLabel(v)}, {col.label}"
                ondragover={(e) => { if (!drag) return; e.preventDefault(); over = cellKey(v, col.key); }} ondrop={(e) => onDrop(e, v, col.key)}>
                {#each shown.filter((c) => laneOf(c, groupBy) === v && c.status === col.key) as c (c.id)}
                  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a focusable card: Space grabs, Enter or click opens, see onKey) -->
                  <li data-id={c.id} tabindex="0" draggable="true" aria-describedby="{uid}-help"
                    class={['board-card', ci === columns.length - 1 && 'is-done', grabbed === c.id && 'is-grabbed', drag === c.id && 'is-dragging']}
                    onkeydown={(e) => onKey(e, c)} onclick={() => { if (!grabbed) open = c.id; }}
                    ondragstart={(e) => { e.dataTransfer?.setData('text/plain', c.id); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; drag = c.id; }}
                    ondragend={() => { drag = null; over = null; }}>
                    <p class="board-card-title">{c.title}</p>
                    {#if c.epic || c.labels?.length}<div class="board-card-tags">
                      {#if c.epic}<span class="epic-tag" style:--e="var(--{tone(c.epic)})"><span class="sr-only">{`${t('board.epic')}: `}</span>{epicName(c.epic)}</span>{/if}
                      {#each c.labels ?? [] as l (l)}<span class="badge badge-neutral">{l}</span>{/each}
                    </div>{/if}
                    <div class="board-card-meta">
                      <span class="issue-type type-{c.type}" title={t(`board.type.${c.type}`)}><Icon name={TYPE_ICON[c.type] ?? 'check'} /><span class="sr-only">{t(`board.type.${c.type}`)}</span></span>
                      <span class="board-key">{c.id}</span><span class="board-spacer"></span>
                      {#if c.points != null}<span class="board-points" title={t('board.points')}><span class="sr-only">{`${t('board.points')}: `}</span>{c.points}</span>{/if}
                      {@render prio(c.priority)}{@render avatar(c.assignee)}
                    </div>
                  </li>
                {/each}
              </ul>
            {/each}
          </div>
        </section>
      {/each}
      {#if !shown.length}<p class="board-empty text-muted">{t('board.noMatch')}</p>{/if}
    </div>
  </div>
  <p class="sr-only" id="{uid}-help">{t('board.help')}</p>
  <div class="sr-only" aria-live="assertive">{announce}</div>
  <Modal open={!!openCard} title={openCard ? `${openCard.id}: ${openCard.title}` : ''} onClose={closeCard} footer={openCard ? moveButtons : undefined}>
    {#if openCard}
      <dl class="board-details">
        <dt>{t('board.status')}</dt><dd>{colLabel(openCard.status)}</dd>
        <dt>{t('board.typeLabel')}</dt><dd>{t(`board.type.${openCard.type}`)}</dd>
        <dt>{t('board.group.assignee')}</dt><dd>{openCard.assignee ?? t('board.unassigned')}</dd>
        <dt>{t('board.epic')}</dt><dd>{openCard.epic ? epicName(openCard.epic) : t('board.none')}</dd>
        <dt>{t('board.group.priority')}</dt><dd>{openCard.priority ? t(`board.priority.${openCard.priority}`) : t('board.none')}</dd>
        <dt>{t('board.points')}</dt><dd>{openCard.points ?? '–'}</dd>
      </dl>
    {/if}
  </Modal>
</div>
