import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../Icon/Icon';
import './Panels.css';

export type AlertType = 'info' | 'success' | 'warning' | 'danger' | 'primary';
const ICON: Record<AlertType, IconName> = { info: 'info', success: 'check', warning: 'alert', danger: 'alert', primary: 'bell' };

export interface AlertProps { type?: AlertType; title?: ReactNode; dismissible?: boolean; onDismiss?: () => void; children?: ReactNode; className?: string }

export function Alert({ type = 'info', title, dismissible, onDismiss, children, className }: AlertProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className={['alert', `alert-${type}`, className].filter(Boolean).join(' ')} role={type === 'danger' ? 'alert' : 'status'}>
      <Icon name={ICON[type]} />
      <div>{title && <span className="alert-title">{title}</span>}{children && <p>{children}</p>}</div>
      {dismissible && (
        <button type="button" className="alert-close" aria-label={t('actions.dismiss')} onClick={() => { setOpen(false); onDismiss?.(); }}>
          <Icon name="x" />
        </button>
      )}
    </div>
  );
}
