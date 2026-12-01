import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from './Modal';
import { Button, type Variant } from '../Buttons/Button';
import { Icon, type IconName } from '../Icon/Icon';
import './Modal.css';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  kind?: 'primary' | 'info' | 'danger';
  icon?: IconName;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Alert style: only one button. */
  alert?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** OK/Cancel, confirm and alert dialogs. */
export function ConfirmDialog({ open, title, message, kind = 'primary', icon = 'info', confirmLabel, cancelLabel, alert, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useTranslation();
  const variant: Variant = kind === 'danger' ? 'danger' : kind === 'info' ? 'info' : 'primary';
  return (
    <Modal open={open} title={title} onClose={onCancel}
      footer={<>{!alert && <Button appearance="outline" onClick={onCancel}>{cancelLabel ?? t('actions.cancel')}</Button>}<Button variant={variant} onClick={onConfirm}>{confirmLabel ?? t('actions.ok')}</Button></>}>
      <div className={`modal-icon ${kind}`}><Icon name={icon} /></div>
      <p>{message}</p>
    </Modal>
  );
}
