import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon, type IconName } from '../Icon/Icon';
import './Media.css';

export interface MenuItem { id: string; label: string; icon?: IconName }

export interface ContextMenuProps { at: { x: number; y: number } | null; items: MenuItem[]; onSelect: (id: string) => void; onClose: () => void; label?: string }

/** Positioned menu with arrow-key navigation; closes on Escape or outside click. */
export function ContextMenu({ at, items, onSelect, onClose, label = 'Image menu' }: ContextMenuProps) {
  const ref = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  useLayoutEffect(() => {
    if (!at || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setPos({ left: Math.min(at.x, window.innerWidth - r.width - 8), top: Math.min(at.y, window.innerHeight - r.height - 8) });
    ref.current.querySelector('button')?.focus();
  }, [at]);
  useEffect(() => {
    if (!at) return;
    const off = (e: Event) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [at, onClose]);
  const onKey = (e: KeyboardEvent) => {
    const b = [...(ref.current?.querySelectorAll('button') ?? [])], i = b.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length]?.focus(); }
  };
  if (!at) return null;
  return (
    <ul ref={ref} className="ctx-menu" role="menu" aria-label={label} style={pos} onKeyDown={onKey}>
      {items.map((it) => (
        <li key={it.id} role="none"><button type="button" role="menuitem" onClick={() => { onSelect(it.id); onClose(); }}>{it.icon && <Icon name={it.icon} />}{it.label}</button></li>
      ))}
    </ul>
  );
}
