import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { text } from '../../../test/snippet';
import Modal from './Modal.svelte';
import ConfirmDialog from './ConfirmDialog.svelte';

describe('Modal', () => {
  it('opens as a dialog and closes from the close button', async () => {
    const onClose = vi.fn();
    render(Modal, { open: true, title: 'Hello', onClose, children: text('Body') });
    expect(screen.getByRole('dialog')).toHaveAttribute('open');
    await userEvent.click(screen.getByRole('button'));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('ConfirmDialog', () => {
  it('confirms and cancels', async () => {
    const onConfirm = vi.fn(), onCancel = vi.fn();
    render(ConfirmDialog, { open: true, title: 'Delete?', message: 'Sure?', kind: 'danger', confirmLabel: 'Delete', cancelLabel: 'No', onConfirm, onCancel });
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(onConfirm).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });
  it('shows a single button in alert mode', () => {
    render(ConfirmDialog, { open: true, alert: true, title: 'Note', message: 'Hi', onConfirm: () => {}, onCancel: () => {} });
    expect(screen.queryByRole('button', { name: /Avbryt|Cancel/ })).not.toBeInTheDocument();
  });
});
