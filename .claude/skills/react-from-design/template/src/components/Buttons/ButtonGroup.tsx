import type { ReactNode } from 'react';
import './Buttons.css';

export function ButtonGroup({ label, children }: { label: string; children: ReactNode }) {
  return <div className="btn-group" role="group" aria-label={label}>{children}</div>;
}
