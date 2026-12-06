import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Empty, ErrorBox, LoadMore, Modal, Spinner } from '../components/ui';
import usePaged from '../hooks/usePaged';
import api, { errMsg } from '../services/api';
import { useToast } from '../context/ToastContext';

export function JoinButton({ room, onChange }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const click = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await (room.isMember ? api.delete(`/communities/${room.slug}/join`) : api.post(`/communities/${room.slug}/join`));
      onChange({ ...room, isMember: data.isMember, memberCount: data.memberCount });
      toast.success(data.isMember ? `Joined ${room.name}` : `Left ${room.name}`);
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  if (room.myRole === 'owner') return <span className="chip">Owner</span>;
  return <button onClick={click} disabled={busy} className={room.isMember ? 'btn-ghost' : 'btn-primary'}>{room.isMember ? 'Joined' : 'Join'}</button>;
}

function CreateRoom({ onClose }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', description: '', rules: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 3) return setError('Room name needs at least 3 characters.');
    if (!form.description.trim()) return setError('Add a short description.');
    setBusy(true);
    try { const { data } = await api.post('/communities', form); toast.success('Room created'); navigate(`/rooms/${data.community.slug}`); }
    catch (err) { setError(errMsg(err)); setBusy(false); }
  };
  return (
    <Modal title="Create a room" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div><label htmlFor="rn" className="label">Name</label><input id="rn" className="input" maxLength={40} value={form.name} onChange={set('name')} /></div>
        <div><label htmlFor="rd" className="label">Description</label><input id="rd" className="input" maxLength={300} value={form.description} onChange={set('description')} placeholder="What is this room about?" /></div>
        <div><label htmlFor="rr" className="label">Rules <span className="font-normal text-muted">(optional)</span></label><textarea id="rr" className="input" rows={3} maxLength={1000} value={form.rules} onChange={set('rules')} /></div>
        {error && <p className="text-sm text-rose" role="alert">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create room'}</button></div>
      </form>
    </Modal>
  );
}

export default function Rooms() {
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const feed = usePaged('/communities', { q });
  useEffect(() => { const t = setTimeout(() => setQ(input.trim()), 350); return () => clearTimeout(t); }, [input]);
  const { items, setItems, loading, error, hasMore, loadMore, reload } = feed;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between"><h1 className="text-2xl font-bold">Rooms</h1><button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} />Create room</button></div>
      <input className="input mb-3" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search rooms" aria-label="Search rooms" />
      {error && !items.length ? <ErrorBox message={error} onRetry={reload} /> : loading && !items.length ? <Spinner /> : !items.length ? (
        <Empty title={q ? `No rooms match "${q}"` : 'No rooms yet'} hint="Start one and invite people in." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((r) => (
            <Link key={r._id} to={`/rooms/${r.slug}`} className="card flex overflow-hidden hover:border-brand">
              <div className="w-2 shrink-0" style={{ background: r.color }} />
              <div className="flex min-w-0 flex-1 flex-col p-4">
                <p className="font-display text-lg font-bold">{r.name}</p>
                <p className="line-clamp-2 text-sm text-muted">{r.description}</p>
                <div className="mt-3 flex items-center justify-between"><span className="text-xs font-medium text-muted">{r.memberCount} {r.memberCount === 1 ? 'member' : 'members'}</span><JoinButton room={r} onChange={(n) => setItems((l) => l.map((x) => (x._id === n._id ? n : x)))} /></div>
              </div>
            </Link>
          ))}
        </div>
      )}
      <LoadMore hasMore={hasMore} loading={loading} onClick={loadMore} />
      {creating && <CreateRoom onClose={() => setCreating(false)} />}
    </div>
  );
}
