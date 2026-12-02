<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { t } from '../../i18n/i18n';
import Button from '../Buttons/Button.vue';
import './Forms.css';

export interface DualListOption {
  value: string;
  label: string;
  /** Can't be picked (stays in the available list). */
  disabled?: boolean;
  /** Can't be moved: a chosen locked item always stays chosen. */
  locked?: boolean;
}

/**
 * Dual list selector (accumulator): pick items from an "available" list into a "chosen" list. v-model = the chosen values, in order.
 * Click toggles, Shift+click selects a range, double-click or Enter moves, Space toggles, Shift+arrows extend,
 * Ctrl/Cmd+A selects all, Delete removes, and items can be dragged between the lists.
 */
const props = defineProps<{
  label: string;
  options: DualListOption[];
  /** Headings of the two lists. Defaults to the translated "Available" / "Selected". */
  labels?: [string, string];
  /** Adds up/down buttons: the order of the value is the user's order. */
  ordered?: boolean;
  help?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  id?: string;
}>();
const model = defineModel<string[]>({ required: true });
/** blur: focus left the control (marks the field as touched). */
const emit = defineEmits<{ blur: [] }>();

type Side = 'a' | 'b';
const SIDES: Side[] = ['a', 'b'];
const other = (k: Side): Side => (k === 'a' ? 'b' : 'a');
const auto = useId();
const uid = computed(() => (props.id ?? auto).replace(/:/g, ''));
const names = computed<Record<Side, string>>(() => ({ a: props.labels?.[0] ?? t('dualList.available'), b: props.labels?.[1] ?? t('dualList.selected') }));
const filter = ref<Record<Side, string>>({ a: '', b: '' });
const hl = ref<Record<Side, string[]>>({ a: [], b: [] });
const active = ref<Record<Side, string | null>>({ a: null, b: null });
const announce = ref('');

const byValue = computed(() => new Map(props.options.map((o) => [o.value, o])));
const fixed = (v: string) => !!(byValue.value.get(v)?.disabled || byValue.value.get(v)?.locked);
const items = computed<Record<Side, DualListOption[]>>(() => ({
  a: props.options.filter((o) => !model.value.includes(o.value)),
  b: model.value.map((v) => byValue.value.get(v)).filter((o): o is DualListOption => !!o),
}));
const vis = computed<Record<Side, DualListOption[]>>(() => {
  const f = (k: Side) => { const q = filter.value[k].trim().toLowerCase(); return items.value[k].filter((o) => o.label.toLowerCase().includes(q)); };
  return { a: f('a'), b: f('b') };
});
const visHl = (k: Side) => hl.value[k].filter((v) => vis.value[k].some((o) => o.value === v));
const optId = (v: string) => `${uid.value}-o${props.options.findIndex((o) => o.value === v)}`;
const labelId = computed(() => `${uid.value}-l`);
const activeIn = (k: Side) => (active.value[k] && vis.value[k].some((o) => o.value === active.value[k]) ? active.value[k] : null);

function move(k: Side, all = false, only?: string[]) {
  const chosenHl = only ?? visHl(k);
  const pick = vis.value[k].filter((o) => !fixed(o.value) && (all || chosenHl.includes(o.value))).map((o) => o.value);
  if (!pick.length) return;
  const t2 = other(k);
  model.value = k === 'a' ? [...model.value, ...pick] : model.value.filter((v) => !pick.includes(v));
  hl.value = { [k]: [], [t2]: pick } as Record<Side, string[]>;
  active.value = { [k]: null, [t2]: pick[0] } as Record<Side, string | null>;
  filter.value = { ...filter.value, [t2]: '' };
  announce.value = t('dualList.moved', { count: pick.length, list: names.value[t2] });
}
function reorder(d: -1 | 1) {
  const arr = [...model.value], sel = hl.value.b.filter((v) => model.value.includes(v));
  const idx = arr.map((v, i) => (sel.includes(v) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return;
  (d < 0 ? idx : idx.reverse()).forEach((i) => { const j = i + d; if (j >= 0 && j < arr.length && !sel.includes(arr[j])) [arr[i], arr[j]] = [arr[j], arr[i]]; });
  model.value = arr;
  announce.value = t(d < 0 ? 'dualList.movedUp' : 'dualList.movedDown');
}
const toggle = (k: Side, v: string) => { const h = hl.value[k]; hl.value = { ...hl.value, [k]: h.includes(v) ? h.filter((x) => x !== v) : [...h, v] }; };

function onItemClick(k: Side, v: string, e: MouseEvent) {
  if (props.disabled) return;
  const a = active.value[k];
  if (e.shiftKey && a) {
    const list = vis.value[k].map((o) => o.value), [x, y] = [list.indexOf(a), list.indexOf(v)].sort((p, q) => p - q);
    hl.value = { ...hl.value, [k]: [...new Set([...hl.value[k], ...list.slice(x, y + 1)])] };
  } else toggle(k, v);
  active.value = { ...active.value, [k]: v };
}
function onKey(k: Side, e: KeyboardEvent) {
  const list = vis.value[k].map((o) => o.value);
  if (!list.length || props.disabled) return;
  const cur = active.value[k], i = cur ? list.indexOf(cur) : -1;
  const go = (n: number) => {
    const v = list[Math.max(0, Math.min(list.length - 1, n))];
    active.value = { ...active.value, [k]: v };
    if (e.shiftKey && !hl.value[k].includes(v)) hl.value = { ...hl.value, [k]: [...hl.value[k], v] };
    document.getElementById(optId(v))?.scrollIntoView?.({ block: 'nearest' });
  };
  if (e.key === 'ArrowDown') go(i + 1);
  else if (e.key === 'ArrowUp') go(i - 1);
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(list.length - 1);
  else if (e.key === ' ' && cur) toggle(k, cur);
  else if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey)) hl.value = { ...hl.value, [k]: list };
  else if (e.key === 'Enter' || (k === 'b' && (e.key === 'Delete' || e.key === 'Backspace'))) {
    const sel = visHl(k);
    move(k, false, sel.length ? sel : cur ? [cur] : []);
  } else return;
  e.preventDefault();
}
function onFocus(k: Side) { if (!active.value[k] && vis.value[k].length) active.value = { ...active.value, [k]: vis.value[k][0].value }; }
function onDragOver(e: DragEvent) { if (!props.disabled) { e.preventDefault(); (e.currentTarget as HTMLElement).classList.add('dl-over'); } }
function onDragLeave(e: DragEvent) { (e.currentTarget as HTMLElement).classList.remove('dl-over'); }
function onDrop(k: Side, e: DragEvent) {
  e.preventDefault(); (e.currentTarget as HTMLElement).classList.remove('dl-over');
  const src = e.dataTransfer?.getData('text/plain') ?? '';
  if (src.startsWith(`${uid.value}|${other(k)}|`)) move(other(k), false, JSON.parse(src.split('|').slice(2).join('|')) as string[]);
}
function onDragStart(k: Side, v: string, e: DragEvent) {
  const sel = hl.value[k].includes(v) ? visHl(k) : [v];
  e.dataTransfer?.setData('text/plain', `${uid.value}|${k}|${JSON.stringify(sel)}`);
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
}
function onGroupBlur(e: FocusEvent) { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) emit('blur'); }

const movable = (k: Side) => vis.value[k].some((o) => !fixed(o.value));
const hasChosenHl = computed(() => hl.value.b.some((v) => model.value.includes(v)));
const actions = computed(() => [
  { act: 'add', icon: 'chevron' as const, text: t('dualList.add'), run: () => move('a'), off: !visHl('a').length },
  { act: 'addAll', icon: 'chevrons' as const, text: t('dualList.addAll'), run: () => move('a', true), off: !movable('a') },
  { act: 'remove', icon: 'chevron' as const, text: t('dualList.remove'), run: () => move('b'), off: !visHl('b').some((v) => !fixed(v)) },
  { act: 'removeAll', icon: 'chevrons' as const, text: t('dualList.removeAll'), run: () => move('b', true), off: !movable('b') },
]);
const orderActions = computed(() => [
  { act: 'up', icon: 'chevron' as const, text: t('dualList.up'), run: () => reorder(-1), off: !hasChosenHl.value },
  { act: 'down', icon: 'chevron' as const, text: t('dualList.down'), run: () => reorder(1), off: !hasChosenHl.value },
]);
const describedBy = computed(() => [props.help && !props.error && `${uid.value}-h`, props.error && `${uid.value}-e`].filter(Boolean).join(' ') || undefined);
const count = (k: Side) => (vis.value[k].length === items.value[k].length ? String(items.value[k].length) : `${vis.value[k].length} / ${items.value[k].length}`);
</script>

<template>
  <div :class="['field', error && 'is-invalid', disabled && 'is-disabled']">
    <span :id="labelId" class="field-label">{{ label }}<span v-if="required" class="req" aria-hidden="true">*</span></span>
    <div :class="['dual-list', disabled && 'is-disabled']" role="group" :aria-labelledby="labelId" :aria-describedby="describedBy" @focusout="onGroupBlur">
      <template v-for="k in SIDES" :key="k">
        <div v-if="k === 'b'" class="dl-actions">
          <Button v-for="b in actions" :key="b.act" appearance="outline" size="sm" icon-only :icon="b.icon" :data-dl="b.act" :aria-label="b.text" :tooltip="b.text" :disabled="disabled || b.off" @click="b.run" />
          <template v-if="ordered">
            <hr />
            <Button v-for="b in orderActions" :key="b.act" appearance="outline" size="sm" icon-only :icon="b.icon" :data-dl="b.act" :aria-label="b.text" :tooltip="b.text" :disabled="disabled || b.off" @click="b.run" />
          </template>
        </div>
        <div :class="['dl-pane', `dl-${k}`]">
          <div class="dl-head"><span :id="`${uid}-${k}h`">{{ names[k] }}</span><span class="badge badge-neutral dl-count">{{ count(k) }}</span></div>
          <input type="search" class="dl-filter" :placeholder="t('dualList.filter')" :aria-label="t('dualList.filterList', { list: names[k] })" :aria-controls="`${uid}-${k}`"
            :value="filter[k]" :disabled="disabled" @input="filter = { ...filter, [k]: ($event.target as HTMLInputElement).value }" />
          <ul :id="`${uid}-${k}`" class="dl-list" role="listbox" aria-multiselectable="true" :aria-labelledby="`${labelId} ${uid}-${k}h`" :tabindex="disabled ? -1 : 0"
            :aria-activedescendant="activeIn(k) ? optId(activeIn(k)!) : undefined" :aria-invalid="k === 'b' && error ? true : undefined"
            @keydown="onKey(k, $event)" @focus="onFocus(k)" @dragover="onDragOver" @dragleave="onDragLeave" @drop="onDrop(k, $event)">
            <template v-if="vis[k].length">
              <li v-for="o in vis[k]" :key="o.value" :id="optId(o.value)" role="option" :aria-selected="hl[k].includes(o.value)" :aria-disabled="fixed(o.value) || undefined"
                :class="o.value === activeIn(k) ? 'active' : undefined" :draggable="!disabled && !fixed(o.value)"
                @click="onItemClick(k, o.value, $event)" @dblclick="!disabled && move(k, false, [o.value])" @dragstart="onDragStart(k, o.value, $event)">{{ o.label }}</li>
            </template>
            <li v-else class="dl-empty" role="presentation">{{ filter[k] ? t('dualList.noMatches') : t('dualList.noItems') }}</li>
          </ul>
        </div>
      </template>
      <span class="sr-only" aria-live="polite">{{ announce }}</span>
    </div>
    <small v-if="help" class="field-help" :id="`${uid}-h`">{{ help }}</small>
    <small v-if="error" class="field-error" :id="`${uid}-e`" role="alert">{{ error }}</small>
  </div>
</template>
