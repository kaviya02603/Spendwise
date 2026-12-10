import { CategoryDialog } from './CategoryDialog';

export function CategoryArchiveDialog({ name, pending, closing, error, onCancel, onConfirm }: {
  name: string;
  pending: boolean;
  closing: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  return <CategoryDialog title={`Archive ${name}?`} pending={pending} closing={closing} onCancel={onCancel}>
    <p>Historical financial records will keep this category. Archiving removes it from the choices for new records.</p>
    {error && <p className="category-error" role="alert">{error}</p>}
    <div className="category-modal-actions">
      <button autoFocus disabled={pending} onClick={onCancel}>Cancel</button>
      <button className="category-danger" disabled={pending} onClick={onConfirm}>
        {pending ? 'Archiving…' : 'Archive category'}
      </button>
    </div>
  </CategoryDialog>;
}
