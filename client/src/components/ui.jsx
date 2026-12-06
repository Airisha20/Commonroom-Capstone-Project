import { useEffect } from 'react';
import { Loader2, X } from 'lucide-react';

export const Spinner = ({ label = 'Loading' }) => (
  <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted" role="status"><Loader2 className="animate-spin" size={18} />{label}…</div>
);
export const Empty = ({ title, hint, action }) => (
  <div className="card px-6 py-12 text-center">
    <p className="font-display text-lg font-semibold">{title}</p>
    {hint && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{hint}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
export const ErrorBox = ({ message, onRetry }) => (
  <div className="card border-rose/30 px-4 py-4 text-sm text-rose" role="alert">
    {message} {onRetry && <button onClick={onRetry} className="ml-1 font-semibold underline cursor-pointer">Try again</button>}
  </div>
);
export const LoadMore = ({ hasMore, loading, onClick }) =>
  hasMore ? <div className="py-3 text-center"><button className="btn-ghost" onClick={onClick} disabled={loading}>{loading ? 'Loading…' : 'Load more'}</button></div> : null;

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="card max-h-[90vh] w-full overflow-y-auto rounded-b-none p-5 shadow-xl sm:max-w-md sm:rounded-b-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-muted hover:bg-paper cursor-pointer"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Used before every destructive action.
export function ConfirmDialog({ title, message, confirmLabel = 'Delete', onConfirm, onClose, busy }) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="text-sm text-muted">{message}</div>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Working…' : confirmLabel}</button>
      </div>
    </Modal>
  );
}
