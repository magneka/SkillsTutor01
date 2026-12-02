import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import Modal from './Modal.vue';
import ConfirmDialog from './ConfirmDialog.vue';

describe('Modal', () => {
  it('opens as a dialog and closes from the close button', async () => {
    const onClose = vi.fn();
    render(Modal, { props: { open: true, title: 'Hello', onClose }, slots: { default: 'Body' } });
    expect(screen.getByRole('dialog')).toHaveAttribute('open');
    await userEvent.click(screen.getByRole('button'));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('ConfirmDialog', () => {
  it('confirms and cancels', async () => {
    const onConfirm = vi.fn(), onCancel = vi.fn();
    render(ConfirmDialog, { props: { open: true, title: 'Delete?', message: 'Sure?', kind: 'danger', confirmLabel: 'Delete', cancelLabel: 'No', onConfirm, onCancel } });
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(onConfirm).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });
  it('shows a single button in alert mode', () => {
    render(ConfirmDialog, { props: { open: true, alert: true, title: 'Note', message: 'Hi' } });
    expect(screen.queryByRole('button', { name: /Avbryt|Cancel/ })).not.toBeInTheDocument();
  });
});
