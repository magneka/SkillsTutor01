import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '../../i18n/i18n';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

describe('Modal', () => {
  it('opens as a dialog and closes from the close button', async () => {
    const onClose = vi.fn();
    render(<Modal open title="Hello" onClose={onClose}>Body</Modal>);
    expect(screen.getByRole('dialog')).toHaveAttribute('open');
    await userEvent.click(screen.getByRole('button'));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('ConfirmDialog', () => {
  it('confirms and cancels', async () => {
    const onConfirm = vi.fn(), onCancel = vi.fn();
    render(<ConfirmDialog open title="Delete?" message="Sure?" kind="danger" confirmLabel="Delete" cancelLabel="No" onConfirm={onConfirm} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(onConfirm).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });
  it('shows a single button in alert mode', () => {
    render(<ConfirmDialog open alert title="Note" message="Hi" onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByRole('button', { name: /Avbryt|Cancel/ })).not.toBeInTheDocument();
  });
});
