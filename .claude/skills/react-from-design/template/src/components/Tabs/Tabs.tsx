import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import './Tabs.css';

export interface TabItem { id: string; label: ReactNode; content: ReactNode; disabled?: boolean }

export interface TabsProps {
  items: TabItem[];
  label: string;
  variant?: 'underline' | 'bordered' | 'pills' | 'filled';
  /** Colour accent: primary-bordered or accent pills. */
  color?: 'default' | 'primary' | 'accent';
  defaultTab?: string;
  onChange?: (id: string) => void;
}

/** WAI-ARIA tabs: arrow keys, Home/End, disabled tabs are skipped. */
export function Tabs({ items, label, variant = 'underline', color = 'default', defaultTab, onChange }: TabsProps) {
  const uid = useId();
  const [active, setActive] = useState(defaultTab ?? items.find((i) => !i.disabled)?.id);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const enabled = items.filter((i) => !i.disabled);
  const select = (id: string) => { setActive(id); onChange?.(id); refs.current[id]?.focus(); };
  const onKey = (e: KeyboardEvent) => {
    const i = enabled.findIndex((t) => t.id === active);
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (step) { e.preventDefault(); select(enabled[(i + step + enabled.length) % enabled.length].id); }
    else if (e.key === 'Home') { e.preventDefault(); select(enabled[0].id); }
    else if (e.key === 'End') { e.preventDefault(); select(enabled[enabled.length - 1].id); }
  };
  const cls = ['tabs', variant !== 'underline' && `tabs-${variant}`, color !== 'default' && `tabs-${color}`].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <div className="tab-list" role="tablist" aria-label={label} onKeyDown={onKey}>
        {items.map((t) => (
          <button key={t.id} ref={(el) => { refs.current[t.id] = el; }} type="button" role="tab" className="tab" id={`${uid}-t-${t.id}`}
            aria-controls={`${uid}-p-${t.id}`} aria-selected={active === t.id} aria-disabled={t.disabled || undefined} tabIndex={active === t.id ? 0 : -1}
            onClick={() => !t.disabled && select(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {items.map((t) => (
        <div key={t.id} className="tab-panel" role="tabpanel" id={`${uid}-p-${t.id}`} aria-labelledby={`${uid}-t-${t.id}`} hidden={active !== t.id}>
          {active === t.id && t.content}
        </div>
      ))}
    </div>
  );
}
