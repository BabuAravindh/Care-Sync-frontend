import Modal from './Modal';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  working = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="mb-4 text-sm text-text-muted">{message}</p>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={working}>
          Cancel
        </button>
        <button type="button" className="btn-danger" onClick={onConfirm} disabled={working}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
