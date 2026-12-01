import { useId, useState, type DragEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Buttons/Button';
import './Forms.css';

export interface DualListOption {
  value: string;
  label: string;
  /** Can't be picked (stays in the available list). */
  disabled?: boolean;
  /** Can't be moved: a chosen locked item always stays chosen. */
  locked?: boolean;
}

export interface DualListProps {
  label: ReactNode;
  options: DualListOption[];
  /** The chosen values, in order. */
  value: string[];
  onChange: (value: string[]) => void;
  /** Headings of the two lists. Defaults to the translated "Available" / "Selected". */
  labels?: [string, string];
  /** Adds up/down buttons: the order of `value` is the user's order. */
  ordered?: boolean;
  help?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
  /** Called when focus leaves the control (marks the field as touched). */
  onBlur?: () => void;
}

type Side = 'a' | 'b';
const other = (k: Side): Side => (k === 'a' ? 'b' : 'a');

/**
 * Dual list selector (accumulator): pick items from an "available" list into a "chosen" list.
 * Click toggles, Shift+click selects a range, double-click or Enter moves, Space toggles, Shift+arrows extend,
 * Ctrl/Cmd+A selects all, Delete removes, and items can be dragged between the lists.
 */
export function DualList({ label, options, value, onChange, labels, ordered, help, error, required, disabled, className, id, onBlur }: DualListProps) {
  const { t } = useTranslation();
  const auto = useId(), uid = (id ?? auto).replace(/:/g, '');
  const names: Record<Side, string> = { a: labels?.[0] ?? t('dualList.available'), b: labels?.[1] ?? t('dualList.selected') };
  const [filter, setFilter] = useState<Record<Side, string>>({ a: '', b: '' });
  const [hl, setHl] = useState<Record<Side, string[]>>({ a: [], b: [] });
  const [active, setActive] = useState<Record<Side, string | null>>({ a: null, b: null });
  const [announce, setAnnounce] = useState('');

  const byValue = new Map(options.map((o) => [o.value, o]));
  const fixed = (v: string) => !!(byValue.get(v)?.disabled || byValue.get(v)?.locked);
  const items: Record<Side, DualListOption[]> = {
    a: options.filter((o) => !value.includes(o.value)),
    b: value.map((v) => byValue.get(v)).filter((o): o is DualListOption => !!o),
  };
  const visible = (k: Side) => { const f = filter[k].trim().toLowerCase(); return items[k].filter((o) => o.label.toLowerCase().includes(f)); };
  const vis: Record<Side, DualListOption[]> = { a: visible('a'), b: visible('b') };
  const visHl = (k: Side) => hl[k].filter((v) => vis[k].some((o) => o.value === v));
  const optId = (v: string) => `${uid}-o${options.findIndex((o) => o.value === v)}`;
  const labelId = `${uid}-l`;

  const move = (k: Side, all = false, only?: string[]) => {
    const chosenHl = only ?? visHl(k);
    const pick = vis[k].filter((o) => !fixed(o.value) && (all || chosenHl.includes(o.value))).map((o) => o.value);
    if (!pick.length) return;
    const t2 = other(k);
    onChange(k === 'a' ? [...value, ...pick] : value.filter((v) => !pick.includes(v)));
    setHl({ [k]: [], [t2]: pick } as Record<Side, string[]>);
    setActive({ [k]: null, [t2]: pick[0] } as Record<Side, string | null>);
    setFilter((f) => ({ ...f, [t2]: '' }));
    setAnnounce(t('dualList.moved', { count: pick.length, list: names[t2] }));
  };
  const reorder = (d: -1 | 1) => {
    const arr = [...value], sel = hl.b.filter((v) => value.includes(v));
    const idx = arr.map((v, i) => (sel.includes(v) ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return;
    (d < 0 ? idx : idx.reverse()).forEach((i) => { const j = i + d; if (j >= 0 && j < arr.length && !sel.includes(arr[j])) [arr[i], arr[j]] = [arr[j], arr[i]]; });
    onChange(arr);
    setAnnounce(t(d < 0 ? 'dualList.movedUp' : 'dualList.movedDown'));
  };
  const toggle = (k: Side, v: string) => setHl((h) => ({ ...h, [k]: h[k].includes(v) ? h[k].filter((x) => x !== v) : [...h[k], v] }));

  const onItemClick = (k: Side, v: string, e: MouseEvent) => {
    if (disabled) return;
    const a = active[k];
    if (e.shiftKey && a) {
      const list = vis[k].map((o) => o.value), [x, y] = [list.indexOf(a), list.indexOf(v)].sort((p, q) => p - q);
      setHl((h) => ({ ...h, [k]: [...new Set([...h[k], ...list.slice(x, y + 1)])] }));
    } else toggle(k, v);
    setActive((s) => ({ ...s, [k]: v }));
  };
  const onKey = (k: Side, e: KeyboardEvent<HTMLUListElement>) => {
    const list = vis[k].map((o) => o.value);
    if (!list.length || disabled) return;
    const i = active[k] ? list.indexOf(active[k]!) : -1;
    const go = (n: number) => {
      const v = list[Math.max(0, Math.min(list.length - 1, n))];
      setActive((s) => ({ ...s, [k]: v }));
      if (e.shiftKey) setHl((h) => ({ ...h, [k]: h[k].includes(v) ? h[k] : [...h[k], v] }));
      document.getElementById(optId(v))?.scrollIntoView?.({ block: 'nearest' });
    };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(list.length - 1);
    else if (e.key === ' ' && active[k]) toggle(k, active[k]!);
    else if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey)) setHl((h) => ({ ...h, [k]: list }));
    else if (e.key === 'Enter' || (k === 'b' && (e.key === 'Delete' || e.key === 'Backspace'))) {
      const sel = visHl(k);
      move(k, false, sel.length ? sel : active[k] ? [active[k]!] : []);
    } else return;
    e.preventDefault();
  };
  const onDrop = (k: Side, e: DragEvent) => {
    e.preventDefault(); e.currentTarget.classList.remove('dl-over');
    const src = e.dataTransfer.getData('text/plain');
    if (src.startsWith(`${uid}|${other(k)}|`)) move(other(k), false, JSON.parse(src.split('|').slice(2).join('|')) as string[]);
  };
  const onDragStart = (k: Side, v: string, e: DragEvent) => {
    const sel = hl[k].includes(v) ? visHl(k) : [v];
    e.dataTransfer.setData('text/plain', `${uid}|${k}|${JSON.stringify(sel)}`);
    e.dataTransfer.effectAllowed = 'move';
  };

  const pane = (k: Side) => {
    const ul = `${uid}-${k}`, head = `${uid}-${k}h`, a = active[k] && vis[k].some((o) => o.value === active[k]) ? active[k] : null;
    return (
      <div className={`dl-pane dl-${k}`}>
        <div className="dl-head"><span id={head}>{names[k]}</span>
          <span className="badge badge-neutral dl-count">{vis[k].length === items[k].length ? items[k].length : `${vis[k].length} / ${items[k].length}`}</span></div>
        <input type="search" className="dl-filter" placeholder={t('dualList.filter')} aria-label={t('dualList.filterList', { list: names[k] })} aria-controls={ul}
          value={filter[k]} disabled={disabled} onChange={(e) => setFilter((f) => ({ ...f, [k]: e.target.value }))} />
        <ul className="dl-list" id={ul} role="listbox" aria-multiselectable="true" aria-labelledby={`${labelId} ${head}`} tabIndex={disabled ? -1 : 0}
          aria-activedescendant={a ? optId(a) : undefined} aria-invalid={k === 'b' && error ? true : undefined}
          onKeyDown={(e) => onKey(k, e)} onFocus={() => { if (!active[k] && vis[k].length) setActive((s) => ({ ...s, [k]: vis[k][0].value })); }}
          onDragOver={(e) => { if (!disabled) { e.preventDefault(); e.currentTarget.classList.add('dl-over'); } }}
          onDragLeave={(e) => e.currentTarget.classList.remove('dl-over')} onDrop={(e) => onDrop(k, e)}>
          {vis[k].length ? vis[k].map((o) => (
            <li key={o.value} id={optId(o.value)} role="option" aria-selected={hl[k].includes(o.value)} aria-disabled={fixed(o.value) || undefined}
              className={o.value === a ? 'active' : undefined} draggable={!disabled && !fixed(o.value)}
              onClick={(e) => onItemClick(k, o.value, e)} onDoubleClick={() => !disabled && move(k, false, [o.value])}
              onDragStart={(e) => onDragStart(k, o.value, e)}>{o.label}</li>
          )) : <li className="dl-empty" role="presentation">{filter[k] ? t('dualList.noMatches') : t('dualList.noItems')}</li>}
        </ul>
      </div>
    );
  };

  const movable = (k: Side) => vis[k].some((o) => !fixed(o.value));
  const btn = (act: string, icon: 'chevron' | 'chevrons', text: string, onClick: () => void, off: boolean) => (
    <Button appearance="outline" size="sm" iconOnly icon={icon} data-dl={act} aria-label={text} tooltip={text} disabled={disabled || off} onClick={onClick} />
  );
  const describedBy = [help && !error && `${uid}-h`, error && `${uid}-e`].filter(Boolean).join(' ') || undefined;

  return (
    <div className={['field', error ? 'is-invalid' : '', disabled ? 'is-disabled' : '', className].filter(Boolean).join(' ')}>
      <span className="field-label" id={labelId}>{label}{required && <span className="req" aria-hidden="true">*</span>}</span>
      <div className={['dual-list', disabled && 'is-disabled'].filter(Boolean).join(' ')} role="group" aria-labelledby={labelId} aria-describedby={describedBy}
        onBlur={(e) => { if (onBlur && !e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur(); }}>
        {pane('a')}
        <div className="dl-actions">
          {btn('add', 'chevron', t('dualList.add'), () => move('a'), !visHl('a').length)}
          {btn('addAll', 'chevrons', t('dualList.addAll'), () => move('a', true), !movable('a'))}
          {btn('remove', 'chevron', t('dualList.remove'), () => move('b'), !visHl('b').some((v) => !fixed(v)))}
          {btn('removeAll', 'chevrons', t('dualList.removeAll'), () => move('b', true), !movable('b'))}
          {ordered && <>
            <hr />
            {btn('up', 'chevron', t('dualList.up'), () => reorder(-1), !hl.b.some((v) => value.includes(v)))}
            {btn('down', 'chevron', t('dualList.down'), () => reorder(1), !hl.b.some((v) => value.includes(v)))}
          </>}
        </div>
        {pane('b')}
        <span className="sr-only" aria-live="polite">{announce}</span>
      </div>
      {help && <small className="field-help" id={`${uid}-h`}>{help}</small>}
      {error && <small className="field-error" id={`${uid}-e`} role="alert">{error}</small>}
    </div>
  );
}
