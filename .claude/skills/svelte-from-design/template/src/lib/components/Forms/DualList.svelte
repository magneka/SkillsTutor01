<script module lang="ts">
  export interface DualListOption {
    value: string;
    label: string;
    /** Can't be picked (stays in the available list). */
    disabled?: boolean;
    /** Can't be moved: a chosen locked item always stays chosen. */
    locked?: boolean;
  }
  type Side = 'a' | 'b';
  const other = (k: Side): Side => (k === 'a' ? 'b' : 'a');
</script>

<script lang="ts">
  import { t } from '../../i18n/i18n.svelte';
  import Button from '../Buttons/Button.svelte';
  import './Forms.css';

  interface Props {
    label: string;
    options: DualListOption[];
    /** The chosen values, in order. Use bind:value, or value + onChange. */
    value?: string[];
    onChange?: (value: string[]) => void;
    /** Headings of the two lists. Defaults to the translated "Available" / "Selected". */
    labels?: [string, string];
    /** Adds up/down buttons: the order of `value` is the user's order. */
    ordered?: boolean;
    help?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    class?: string;
    id?: string;
    /** Called when focus leaves the control (marks the field as touched). */
    onBlur?: () => void;
  }

  /**
   * Dual list selector (accumulator): pick items from an "available" list into a "chosen" list.
   * Click toggles, Shift+click selects a range, double-click or Enter moves, Space toggles, Shift+arrows extend,
   * Ctrl/Cmd+A selects all, Delete removes, and items can be dragged between the lists.
   */
  let { label, options, value = $bindable([]), onChange, labels, ordered, help, error, required, disabled, class: className, id, onBlur }: Props = $props();
  const auto = $props.id();
  const uid = $derived((id ?? auto).replace(/:/g, ''));
  const labelId = $derived(`${uid}-l`);

  let filter = $state<Record<Side, string>>({ a: '', b: '' });
  let hl = $state<Record<Side, string[]>>({ a: [], b: [] });
  let active = $state<Record<Side, string | null>>({ a: null, b: null });
  let announce = $state('');

  const names = $derived<Record<Side, string>>({ a: labels?.[0] ?? t('dualList.available'), b: labels?.[1] ?? t('dualList.selected') });
  const byValue = $derived(new Map(options.map((o) => [o.value, o])));
  const fixed = (v: string) => !!(byValue.get(v)?.disabled || byValue.get(v)?.locked);
  const items = $derived<Record<Side, DualListOption[]>>({
    a: options.filter((o) => !value.includes(o.value)),
    b: value.map((v) => byValue.get(v)).filter((o): o is DualListOption => !!o),
  });
  const visible = (k: Side) => { const f = filter[k].trim().toLowerCase(); return items[k].filter((o) => o.label.toLowerCase().includes(f)); };
  const vis = $derived<Record<Side, DualListOption[]>>({ a: visible('a'), b: visible('b') });
  const visHl = (k: Side) => hl[k].filter((v) => vis[k].some((o) => o.value === v));
  const optId = (v: string) => `${uid}-o${options.findIndex((o) => o.value === v)}`;

  const set = (next: string[]) => { value = next; onChange?.(next); };

  function move(k: Side, all = false, only?: string[]) {
    const chosenHl = only ?? visHl(k);
    const pick = vis[k].filter((o) => !fixed(o.value) && (all || chosenHl.includes(o.value))).map((o) => o.value);
    if (!pick.length) return;
    const to = other(k);
    set(k === 'a' ? [...value, ...pick] : value.filter((v) => !pick.includes(v)));
    hl = { [k]: [], [to]: pick } as Record<Side, string[]>;
    active = { [k]: null, [to]: pick[0] } as Record<Side, string | null>;
    filter[to] = '';
    announce = t('dualList.moved', { count: pick.length, list: names[to] });
  }
  function reorder(d: -1 | 1) {
    const arr = [...value], sel = hl.b.filter((v) => value.includes(v));
    const idx = arr.map((v, i) => (sel.includes(v) ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return;
    (d < 0 ? idx : idx.reverse()).forEach((i) => { const j = i + d; if (j >= 0 && j < arr.length && !sel.includes(arr[j])) [arr[i], arr[j]] = [arr[j], arr[i]]; });
    set(arr);
    announce = t(d < 0 ? 'dualList.movedUp' : 'dualList.movedDown');
  }
  const toggle = (k: Side, v: string) => { hl[k] = hl[k].includes(v) ? hl[k].filter((x) => x !== v) : [...hl[k], v]; };

  function onItemClick(k: Side, v: string, e: MouseEvent) {
    if (disabled) return;
    const a = active[k];
    if (e.shiftKey && a) {
      const list = vis[k].map((o) => o.value), [x, y] = [list.indexOf(a), list.indexOf(v)].sort((p, q) => p - q);
      hl[k] = [...new Set([...hl[k], ...list.slice(x, y + 1)])];
    } else toggle(k, v);
    active[k] = v;
  }
  function onKey(k: Side, e: KeyboardEvent) {
    const list = vis[k].map((o) => o.value);
    if (!list.length || disabled) return;
    const cur = active[k], i = cur ? list.indexOf(cur) : -1;
    const go = (n: number) => {
      const v = list[Math.max(0, Math.min(list.length - 1, n))];
      active[k] = v;
      if (e.shiftKey && !hl[k].includes(v)) hl[k] = [...hl[k], v];
      document.getElementById(optId(v))?.scrollIntoView?.({ block: 'nearest' });
    };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(list.length - 1);
    else if (e.key === ' ' && cur) toggle(k, cur);
    else if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey)) hl[k] = list;
    else if (e.key === 'Enter' || (k === 'b' && (e.key === 'Delete' || e.key === 'Backspace'))) {
      const sel = visHl(k);
      move(k, false, sel.length ? sel : cur ? [cur] : []);
    } else return;
    e.preventDefault();
  }
  function onDrop(k: Side, e: DragEvent) {
    e.preventDefault(); (e.currentTarget as HTMLElement).classList.remove('dl-over');
    const src = e.dataTransfer?.getData('text/plain') ?? '';
    if (src.startsWith(`${uid}|${other(k)}|`)) move(other(k), false, JSON.parse(src.split('|').slice(2).join('|')) as string[]);
  }
  function onDragStart(k: Side, v: string, e: DragEvent) {
    const sel = hl[k].includes(v) ? visHl(k) : [v];
    e.dataTransfer?.setData('text/plain', `${uid}|${k}|${JSON.stringify(sel)}`);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  }
  const movable = (k: Side) => vis[k].some((o) => !fixed(o.value));
  const describedByIds = $derived([help && !error && `${uid}-h`, error && `${uid}-e`].filter(Boolean).join(' ') || undefined);
  const activeOf = (k: Side) => (active[k] && vis[k].some((o) => o.value === active[k]) ? active[k] : null);
</script>

{#snippet pane(k: Side)}
  {@const ul = `${uid}-${k}`}
  {@const head = `${uid}-${k}h`}
  {@const a = activeOf(k)}
  <div class="dl-pane dl-{k}">
    <div class="dl-head"><span id={head}>{names[k]}</span>
      <span class="badge badge-neutral dl-count">{vis[k].length === items[k].length ? items[k].length : `${vis[k].length} / ${items[k].length}`}</span></div>
    <input type="search" class="dl-filter" placeholder={t('dualList.filter')} aria-label={t('dualList.filterList', { list: names[k] })} aria-controls={ul}
      bind:value={filter[k]} {disabled} />
    <ul class="dl-list" id={ul} role="listbox" aria-multiselectable="true" aria-labelledby="{labelId} {head}" tabindex={disabled ? -1 : 0}
      aria-activedescendant={a ? optId(a) : undefined} aria-invalid={k === 'b' && error ? true : undefined}
      onkeydown={(e) => onKey(k, e)} onfocus={() => { if (!active[k] && vis[k].length) active[k] = vis[k][0].value; }}
      ondragover={(e) => { if (!disabled) { e.preventDefault(); e.currentTarget.classList.add('dl-over'); } }}
      ondragleave={(e) => e.currentTarget.classList.remove('dl-over')} ondrop={(e) => onDrop(k, e)}>
      {#each vis[k] as o (o.value)}
        <!-- svelte-ignore a11y_click_events_have_key_events (the listbox handles the keyboard, see onKey) -->
        <li id={optId(o.value)} role="option" aria-selected={hl[k].includes(o.value)} aria-disabled={fixed(o.value) || undefined}
          class={{ active: o.value === a }} draggable={!disabled && !fixed(o.value)}
          onclick={(e) => onItemClick(k, o.value, e)} ondblclick={() => !disabled && move(k, false, [o.value])}
          ondragstart={(e) => onDragStart(k, o.value, e)}>{o.label}</li>
      {:else}
        <li class="dl-empty" role="presentation">{filter[k] ? t('dualList.noMatches') : t('dualList.noItems')}</li>
      {/each}
    </ul>
  </div>
{/snippet}

{#snippet btn(act: string, icon: 'chevron' | 'chevrons', text: string, onclick: () => void, off: boolean)}
  <Button appearance="outline" size="sm" iconOnly {icon} data-dl={act} aria-label={text} tooltip={text} disabled={disabled || off} {onclick} />
{/snippet}

<div class={['field', error && 'is-invalid', disabled && 'is-disabled', className]}>
  <span class="field-label" id={labelId}>{label}{#if required}<span class="req" aria-hidden="true">*</span>{/if}</span>
  <div class={['dual-list', disabled && 'is-disabled']} role="group" aria-labelledby={labelId} aria-describedby={describedByIds}
    onfocusout={(e) => { if (onBlur && !e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur(); }}>
    {@render pane('a')}
    <div class="dl-actions">
      {@render btn('add', 'chevron', t('dualList.add'), () => move('a'), !visHl('a').length)}
      {@render btn('addAll', 'chevrons', t('dualList.addAll'), () => move('a', true), !movable('a'))}
      {@render btn('remove', 'chevron', t('dualList.remove'), () => move('b'), !visHl('b').some((v) => !fixed(v)))}
      {@render btn('removeAll', 'chevrons', t('dualList.removeAll'), () => move('b', true), !movable('b'))}
      {#if ordered}
        <hr />
        {@render btn('up', 'chevron', t('dualList.up'), () => reorder(-1), !hl.b.some((v) => value.includes(v)))}
        {@render btn('down', 'chevron', t('dualList.down'), () => reorder(1), !hl.b.some((v) => value.includes(v)))}
      {/if}
    </div>
    {@render pane('b')}
    <span class="sr-only" aria-live="polite">{announce}</span>
  </div>
  {#if help}<small class="field-help" id="{uid}-h">{help}</small>{/if}
  {#if error}<small class="field-error" id="{uid}-e" role="alert">{error}</small>{/if}
</div>
