import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../Icon/Icon';
import './Modal.css';

export interface ModalProps {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  size?: 'md' | 'lg';
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Native <dialog>: focus trap, Esc to close, focus returns to the opener. */
export function Modal({ open, title, onClose, size = 'md', footer, children, className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useTranslation();
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={['modal', size === 'lg' && 'modal-lg', className].filter(Boolean).join(' ')} aria-label={typeof title === 'string' ? title : undefined}
      onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="modal-header"><h2>{title}</h2><button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={t('actions.close')} onClick={onClose}><Icon name="x" /></button></div>
      <div className="modal-body">{children}</div>
      {footer && <div className="modal-footer">{footer}</div>}
    </dialog>
  );
}
