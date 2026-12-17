<script setup lang="ts">
import { computed, h, nextTick, ref, useId, type FunctionalComponent } from 'vue';
import { t } from '../../i18n/i18n';
import Icon from '../Icon/Icon.vue';
import Modal from '../Modal/Modal.vue';
import type { IconName } from '../Icon/icons';
import { applyMove, laneOf, lanesFor, type BoardCard, type BoardColumn, type GroupBy, type IssueType, type Priority } from './boardModel';
import './Board.css';

export interface BoardMove { id: string; status: string; lane?: string; beforeId?: string }

/**
 * Task board with swimlanes: status columns with WIP limits, lanes grouped by assignee, epic or priority.
 * Drag and drop between columns and lanes; keyboard: arrows move focus, Space picks up / drops, arrows move, Esc cancels,
 * Enter or click opens the card (with move buttons for touch). Controlled: state lives in the caller (the board store).
 */
const props = withDefaults(defineProps<{
  columns: BoardColumn[];
  /** Cards in display order. `title` is shown as is. */
  cards: BoardCard[];
  groupBy: GroupBy;
  /** Lane values that are collapsed. */
  collapsed: string[];
  filter: string;
  locale?: string;
  /** Display name for an epic value (epics can be keys). Defaults to the value. */
  epicName?: (epic: string) => string;
}>(), { locale: undefined, epicName: (e: string) => e });
const emit = defineEmits<{
  move: [m: BoardMove];
  /** Put back the cards as they were before a keyboard move (Esc). */
  restore: [cards: BoardCard[]];
  groupBy: [g: GroupBy];
  toggleLane: [lane: string];
  collapse: [lanes: string[]];
  filter: [s: string];
}>();

const TYPE_ICON: Record<IssueType, IconName> = { story: 'bookmark', bug: 'bug', task: 'check' };
const PRIO_ICON: Record<Priority, IconName> = { highest: 'chevrons', high: 'chevron', medium: 'equal', low: 'chevron' };
const TONES = ['primary', 'accent', 'extra1', 'extra2', 'secondary'];
const GROUPS: GroupBy[] = ['assignee', 'epic', 'priority', ''];
const tone = (s: string) => TONES[[...s].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TONES.length];
const cellKey = (lane: string, col: string) => `${lane}\u0000${col}`;

const uid = useId().replace(/:/g, '');
const root = ref<HTMLDivElement | null>(null);
const grabbed = ref<string | null>(null);
let snapshot: BoardCard[] | null = null;
const announce = ref('');
const open = ref<string | null>(null);
const drag = ref<string | null>(null);
const over = ref<string | null>(null);

const term = computed(() => props.filter.trim().toLowerCase());
const match = (c: BoardCard) => !term.value || [c.id, c.title, c.epic && props.epicName(c.epic), c.assignee, ...(c.labels ?? [])].some((v) => String(v ?? '').toLowerCase().includes(term.value));
const allLanes = computed(() => lanesFor(props.cards, props.groupBy, props.locale));
const shown = computed(() => props.cards.filter(match));
const lanes = computed(() => allLanes.value.filter((v) => !term.value || shown.value.some((c) => laneOf(c, props.groupBy) === v)));
const openLanes = computed(() => lanes.value.filter((v) => !props.collapsed.includes(v)));
const cardsIn = (lane: string, col: string) => shown.value.filter((c) => laneOf(c, props.groupBy) === lane && c.status === col);
const ids = (lane: string, col: string) => cardsIn(lane, col).map((c) => c.id);
const laneCount = (lane: string) => shown.value.filter((c) => laneOf(c, props.groupBy) === lane).length;
const counts = computed(() => props.columns.map((col) => props.cards.filter((c) => c.status === col.key).length));
const allCollapsed = computed(() => !!props.groupBy && allLanes.value.every((v) => props.collapsed.includes(v)));
const openCard = computed(() => props.cards.find((c) => c.id === open.value));

const laneLabel = (v: string) => !props.groupBy ? t('board.allIssues') : v ? (props.groupBy === 'priority' ? t(`board.priority.${v}`) : props.groupBy === 'epic' ? props.epicName(v) : v)
  : t(props.groupBy === 'assignee' ? 'board.unassigned' : props.groupBy === 'epic' ? 'board.noEpic' : 'board.noPriority');
const colLabel = (k: string) => props.columns.find((c) => c.key === k)?.label ?? k;
const where = (list: BoardCard[], id: string) => {
  const c = list.find((x) => x.id === id)!; const lane = laneOf(c, props.groupBy);
  const inCell = list.filter((x) => laneOf(x, props.groupBy) === lane && x.status === c.status && match(x)).map((x) => x.id);
  return t('board.position', { col: colLabel(c.status), lane: props.groupBy ? `, ${laneLabel(lane)}` : '', n: inCell.indexOf(id) + 1, total: inCell.length });
};
/** Focus a card after the next render (a moved card is a new element in another cell). */
const focusCard = (id: string) => nextTick(() => root.value?.querySelector<HTMLElement>(`.board-card[data-id="${CSS.escape(id)}"]`)?.focus());
const doMove = (m: BoardMove, msg: 'moved' | null) => {
  const next = props.cards.map((c) => ({ ...c })); applyMove(next, { ...m, groupBy: props.groupBy });
  emit('move', m); void focusCard(m.id);
  announce.value = msg ? t(`board.${msg}`, { id: m.id, where: where(next, m.id) }) : where(next, m.id);
};
const drop = (c: BoardCard) => { grabbed.value = null; snapshot = null; announce.value = t('board.dropped', { id: c.id, where: where(props.cards, c.id) }); };

function onKey(e: KeyboardEvent, c: BoardCard) {
  const k = e.key, cols = props.columns, lane = laneOf(c, props.groupBy), ci = cols.findIndex((x) => x.key === c.status);
  const here = ids(lane, c.status), idx = here.indexOf(c.id), ol = openLanes.value, li = ol.indexOf(lane);
  if (k === 'Tab' && grabbed.value) { drop(c); return; }
  if (!k.startsWith('Arrow') && k !== ' ' && k !== 'Enter' && k !== 'Escape') return;
  e.preventDefault();
  if (!grabbed.value) {
    if (k === ' ') { grabbed.value = c.id; snapshot = props.cards.map((x) => ({ ...x })); announce.value = t('board.pickedUp', { id: c.id, where: where(props.cards, c.id) }); }
    else if (k === 'Enter') open.value = c.id;
    else if (k === 'ArrowUp' || k === 'ArrowDown') { // previous / next card in this column, across open lanes
      const col = ol.flatMap((v) => ids(v, c.status)), n = col[col.indexOf(c.id) + (k === 'ArrowUp' ? -1 : 1)];
      if (n) void focusCard(n);
    } else if (k === 'ArrowLeft' || k === 'ArrowRight') { // nearest card in the next non-empty column of this lane
      const d = k === 'ArrowLeft' ? -1 : 1;
      for (let i = ci + d; i >= 0 && i < cols.length; i += d) { const o = ids(lane, cols[i].key); if (o.length) { void focusCard(o[Math.min(idx, o.length - 1)]); break; } }
    }
    return;
  }
  if (k === ' ' || k === 'Enter') { drop(c); return; }
  if (k === 'Escape') {
    const s = snapshot; grabbed.value = null; snapshot = null;
    if (s) { emit('restore', s); void focusCard(c.id); announce.value = t('board.cancelled', { where: where(s, c.id) }); }
    return;
  }
  const others = (l: string, col: string) => ids(l, col).filter((x) => x !== c.id);
  let m: BoardMove | null = null;
  if (k === 'ArrowLeft' && ci > 0) m = { id: c.id, status: cols[ci - 1].key, lane, beforeId: others(lane, cols[ci - 1].key)[idx] };
  if (k === 'ArrowRight' && ci < cols.length - 1) m = { id: c.id, status: cols[ci + 1].key, lane, beforeId: others(lane, cols[ci + 1].key)[idx] };
  if (k === 'ArrowUp') m = idx > 0 ? { id: c.id, status: c.status, lane, beforeId: here[idx - 1] } : li > 0 ? { id: c.id, status: c.status, lane: ol[li - 1] } : null;
  if (k === 'ArrowDown') m = idx < here.length - 1 ? { id: c.id, status: c.status, lane, beforeId: others(lane, c.status)[idx + 1] }
    : li >= 0 && li < ol.length - 1 ? { id: c.id, status: c.status, lane: ol[li + 1], beforeId: ids(ol[li + 1], c.status)[0] } : null;
  if (m) doMove(m, null);
}

function onDragStart(e: DragEvent, c: BoardCard) {
  e.dataTransfer?.setData('text/plain', c.id);
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  drag.value = c.id;
}
const onDragEnd = () => { drag.value = null; over.value = null; };
function onDragOver(e: DragEvent, lane: string, col: string) { if (!drag.value) return; e.preventDefault(); over.value = cellKey(lane, col); }
function onDrop(e: DragEvent, lane: string, col: string) {
  const id = drag.value; if (!id) return; e.preventDefault();
  const before = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.board-card')].find((x) => x.dataset.id !== id && e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2);
  doMove({ id, status: col, lane, beforeId: before?.dataset.id }, 'moved'); onDragEnd();
}
const onCardClick = (c: BoardCard) => { if (!grabbed.value) open.value = c.id; };
const closeCard = () => { const id = openCard.value?.id; open.value = null; if (id) void focusCard(id); };
const moveFromDialog = (c: BoardCard, status: string) => { open.value = null; doMove({ id: c.id, status, lane: laneOf(c, props.groupBy) }, 'moved'); };

const cardClass = (c: BoardCard, ci: number) => ['board-card', ci === props.columns.length - 1 && 'is-done', grabbed.value === c.id && 'is-grabbed', drag.value === c.id && 'is-dragging'];
const prioText = (p: string) => t('board.priorityOf', { p: t(`board.priority.${p}`) });

/** Assignee avatar (initials with a tone from the name), or the "unassigned" icon. */
const Avatar: FunctionalComponent<{ name?: string }> = ({ name: n }) => n
  ? h('span', { class: 'avatar', style: { '--av': `var(--${tone(n)})`, '--avf': `var(--${tone(n)}-fg)` }, title: n }, [
    h('span', { 'aria-hidden': 'true' }, n.split(' ').map((w) => w[0]).slice(0, 2).join('')), h('span', { class: 'sr-only' }, t('board.assignee', { name: n }))])
  : h('span', { class: 'avatar avatar-empty', title: t('board.unassigned') }, [h(Icon, { name: 'user' }), h('span', { class: 'sr-only' }, t('board.unassigned'))]);
/** Priority icon with a text for screen readers. */
const Prio: FunctionalComponent<{ p?: string }> = ({ p }) => p
  ? h('span', { class: `priority priority-${p}`, title: prioText(p) }, [h(Icon, { name: PRIO_ICON[p as Priority] ?? 'equal' }), h('span', { class: 'sr-only' }, prioText(p))])
  : null;
</script>

<template>
  <div ref="root" class="board">
    <div class="board-toolbar">
      <input type="search" :placeholder="t('board.filter')" :aria-label="t('board.filter')" :value="filter" @input="emit('filter', ($event.target as HTMLInputElement).value)" />
      <label>{{ t('board.groupBy') }} <select :value="groupBy" @change="emit('groupBy', ($event.target as HTMLSelectElement).value as GroupBy)">
        <option v-for="g in GROUPS" :key="g" :value="g">{{ t(`board.group.${g || 'none'}`) }}</option>
      </select></label>
      <button type="button" class="btn btn-ghost btn-sm" :disabled="!groupBy" @click="emit('collapse', allCollapsed ? [] : allLanes)">{{ t(allCollapsed ? 'board.expandAll' : 'board.collapseAll') }}</button>
      <span class="badge badge-neutral">{{ t('board.issues', { count: shown.length }) }}</span>
    </div>
    <div class="board-scroll">
      <div class="board-inner" :style="{ '--cols': columns.length }">
        <div class="board-row board-head">
          <div v-for="(col, i) in columns" :key="col.key" :class="['board-col-head', !!col.limit && counts[i] > col.limit && 'is-over-limit']"><span>{{ col.label }}</span>
            <span class="board-count">{{ counts[i] }}<small v-if="col.limit"> / {{ t('board.max', { n: col.limit }) }}</small><span v-if="!!col.limit && counts[i] > col.limit" class="sr-only">{{ t('board.overLimit') }}</span></span></div>
        </div>
        <section v-for="(v, li) in lanes" :key="v || '\u0000'" class="board-lane" :aria-label="laneLabel(v)">
          <h3 v-if="groupBy" class="board-lane-head"><button type="button" :aria-expanded="!collapsed.includes(v)" :aria-controls="`${uid}-l${li}`" @click="emit('toggleLane', v)">
            <Icon name="chevron" /><Avatar v-if="groupBy === 'assignee'" :name="v || undefined" /><Prio v-else-if="groupBy === 'priority'" :p="v" /><span v-else-if="v" class="epic-dot" :style="{ '--e': `var(--${tone(v)})` }" />
            <span class="board-lane-name">{{ laneLabel(v) }}</span><span class="board-lane-count">{{ t('board.issues', { count: laneCount(v) }) }}</span></button></h3>
          <div :id="`${uid}-l${li}`" class="board-row" :hidden="collapsed.includes(v)">
            <ul v-for="(col, ci) in columns" :key="col.key" :class="['board-cell', over === cellKey(v, col.key) && 'drop-target']" :aria-label="`${laneLabel(v)}, ${col.label}`"
              @dragover="onDragOver($event, v, col.key)" @drop="onDrop($event, v, col.key)">
              <li v-for="c in cardsIn(v, col.key)" :key="c.id" :data-id="c.id" tabindex="0" :draggable="true" :aria-describedby="`${uid}-help`" :class="cardClass(c, ci)"
                @keydown="onKey($event, c)" @click="onCardClick(c)" @dragstart="onDragStart($event, c)" @dragend="onDragEnd">
                <p class="board-card-title">{{ c.title }}</p>
                <div v-if="c.epic || c.labels?.length" class="board-card-tags">
                  <span v-if="c.epic" class="epic-tag" :style="{ '--e': `var(--${tone(c.epic)})` }"><span class="sr-only">{{ t('board.epic') }}: </span>{{ epicName(c.epic) }}</span>
                  <span v-for="l in c.labels" :key="l" class="badge badge-neutral">{{ l }}</span>
                </div>
                <div class="board-card-meta">
                  <span :class="['issue-type', `type-${c.type}`]" :title="t(`board.type.${c.type}`)"><Icon :name="TYPE_ICON[c.type] ?? 'check'" /><span class="sr-only">{{ t(`board.type.${c.type}`) }}</span></span>
                  <span class="board-key">{{ c.id }}</span><span class="board-spacer" />
                  <span v-if="c.points != null" class="board-points" :title="t('board.points')"><span class="sr-only">{{ t('board.points') }}: </span>{{ c.points }}</span>
                  <Prio :p="c.priority" /><Avatar :name="c.assignee" />
                </div>
              </li>
            </ul>
          </div>
        </section>
        <p v-if="!shown.length" class="board-empty text-muted">{{ t('board.noMatch') }}</p>
      </div>
    </div>
    <p :id="`${uid}-help`" class="sr-only">{{ t('board.help') }}</p>
    <div class="sr-only" aria-live="assertive">{{ announce }}</div>
    <Modal :open="!!openCard" :title="openCard ? `${openCard.id}: ${openCard.title}` : ''" @close="closeCard">
      <dl v-if="openCard" class="board-details">
        <dt>{{ t('board.status') }}</dt><dd>{{ colLabel(openCard.status) }}</dd>
        <dt>{{ t('board.typeLabel') }}</dt><dd>{{ t(`board.type.${openCard.type}`) }}</dd>
        <dt>{{ t('board.group.assignee') }}</dt><dd>{{ openCard.assignee ?? t('board.unassigned') }}</dd>
        <dt>{{ t('board.epic') }}</dt><dd>{{ openCard.epic ? epicName(openCard.epic) : t('board.none') }}</dd>
        <dt>{{ t('board.group.priority') }}</dt><dd>{{ openCard.priority ? t(`board.priority.${openCard.priority}`) : t('board.none') }}</dd>
        <dt>{{ t('board.points') }}</dt><dd>{{ openCard.points ?? '–' }}</dd>
      </dl>
      <template v-if="openCard" #footer>
        <span class="board-move-label">{{ t('board.moveTo') }}</span>
        <button v-for="col in columns.filter((x) => x.key !== openCard!.status)" :key="col.key" type="button" class="btn btn-outline btn-sm" @click="moveFromDialog(openCard!, col.key)">{{ col.label }}</button>
      </template>
    </Modal>
  </div>
</template>
