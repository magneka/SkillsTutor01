import type { ReactNode } from 'react';
import './Panels.css';

export interface JumbotronProps {
  variant?: 'primary' | 'secondary' | 'accent' | 'soft' | 'outline' | 'gradient';
  size?: 'sm' | 'md';
  /** Full page width (the hero). */
  full?: boolean;
  surface?: number;
  title: ReactNode;
  eyebrow?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function Jumbotron({ variant = 'primary', size = 'md', full, surface, title, eyebrow, children, actions, className }: JumbotronProps) {
  const cls = ['jumbotron', variant !== 'primary' && `jumbotron-${variant}`, size === 'sm' && 'jumbotron-sm', full && 'jumbotron-full', surface && `surface-${surface}`, className].filter(Boolean).join(' ');
  const body = (
    <>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      {full ? <h1>{title}</h1> : <h2>{title}</h2>}
      {children && <p>{children}</p>}
      {actions && <div className="demo-row mt-4">{actions}</div>}
    </>
  );
  return <section className={cls}>{full ? <div className="container-xl">{body}</div> : body}</section>;
}
