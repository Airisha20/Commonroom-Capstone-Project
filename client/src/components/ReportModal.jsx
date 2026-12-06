import { useState } from 'react';
import api, { errMsg } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Modal } from './ui';

export default function ReportModal({ targetType, targetId, onClose }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (reason.trim().length < 5) return setError('Give a little more detail (at least 5 characters).');
    setBusy(true);
    try {
      const { data } = await api.post('/reports', { targetType, targetId, reason });
      toast.success(data.message);
      onClose();
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Modal title={`Report this ${targetType}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <label htmlFor="reason" className="label">What is wrong?</label>
        <textarea id="reason" className="input" rows={4} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Spam, harassment, something else…" />
        <p className="mt-1 text-xs text-muted">{reason.length}/300. A moderator will review it.</p>
        {error && <p className="mt-2 text-sm text-rose" role="alert">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button>
        </div>
      </form>
    </Modal>
  );
}
