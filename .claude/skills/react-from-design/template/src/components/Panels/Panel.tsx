import type { ReactNode } from 'react';
import { Icon, type IconName } from '../Icon/Icon';
import './Panels.css';

export type PanelVariant = 'default' | 'primary' | 'secondary' | 'accent' | 'extra' | 'soft' | 'soft-accent' | 'edge' | 'dashed' | 'dark' | 'thick';

export interface PanelProps {
  variant?: PanelVariant;
  /** Use one of the site's own surfaces (.surface-N from the design system). */
  surface?: number;
  title?: ReactNode;
  icon?: IconName;
  footer?: ReactNode;
  className?: string;
  children?: ReactNode;
}

export function Panel({ variant = 'default', surface, title, icon, footer, className, children }: PanelProps) {
  const cls = ['panel', variant !== 'default' && `panel-${variant}`, surface && `surface-${surface}`, className].filter(Boolean).join(' ');
  return (
    <section className={cls}>
      {title && <div className="panel-header">{icon && <Icon name={icon} />}{title}</div>}
      <div className="panel-body">{children}</div>
      {footer && <div className="panel-footer">{footer}</div>}
    </section>
  );
}
