import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { ConfirmDialog, Empty, ErrorBox, LoadMore, Spinner } from '../components/ui';
import usePaged from '../hooks/usePaged';
import api, { errMsg, media } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../utils/time';

function Stats() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get('/admin/stats').then((r) => setS(r.data)).catch(() => setS(false)); }, []);
  if (s === null) return <Spinner />;
  if (s === false) return <ErrorBox message="Could not load stats." />;
  const rows = [['Members', s.users], ['Suspended', s.suspended], ['Posts', s.posts], ['Rooms', s.communities], ['Open reports', s.openReports]];
  return <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">{rows.map(([k, v]) => <div key={k} className="card p-4"><dt className="text-sm text-muted">{k}</dt><dd className="font-display text-3xl font-bold">{v}</dd></div>)}</dl>;
}

function Reports() {
  const toast = useToast();
  const [status, setStatus] = useState('open');
  const [pending, setPending] = useState(null); // { report, action }
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const { items, setItems, loading, error, hasMore, loadMore, reload } = usePaged('/admin/reports', { status });

  const LABEL = { remove_content: 'Remove post', suspend_user: 'Suspend user', dismiss: 'Dismiss report' };
  const run = async () => {
    setBusy(true);
    try {
      await api.patch(`/admin/reports/${pending.report._id}`, { action: pending.action, note });
      setItems((l) => l.filter((r) => r._id !== pending.report._id));
      toast.success(`${LABEL[pending.action]}: done`);
      setPending(null); setNote('');
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="mb-3 flex gap-2">{['open', 'resolved', 'dismissed'].map((s) => <button key={s} onClick={() => setStatus(s)} className={`btn-ghost capitalize ${status === s ? 'border-brand text-brand-deep' : ''}`}>{s}</button>)}</div>
      {error && !items.length ? <ErrorBox message={error} onRetry={reload} /> : loading && !items.length ? <Spinner /> : !items.length ? <Empty title={status === 'open' ? 'No open reports' : `No ${status} reports`} hint="Nice and quiet." /> : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r._id} className="card p-4">
              <p className="text-sm"><strong>@{r.reporter?.username}</strong> reported a <strong>{r.targetType}</strong> · <span className="text-muted">{timeAgo(r.createdAt)}</span></p>
              <p className="mt-1 rounded-lg bg-paper px-3 py-2 text-sm">"{r.reason}"</p>
              <div className="mt-2 rounded-lg border border-line p-3 text-sm">
                {!r.target ? <span className="text-muted">The reported {r.targetType} no longer exists.</span> : r.targetType === 'post' ? (
                  <>
                    <Link to={`/u/${r.target.author?.username}`} className="font-semibold hover:underline">@{r.target.author?.username}</Link>
                    <p className="mt-1 whitespace-pre-wrap">{r.target.text}</p>
                    {r.target.mediaUrl && <img src={media(r.target.mediaUrl)} alt="" className="mt-2 max-h-40 rounded" />}
                    <Link to={`/post/${r.target._id}`} className="mt-1 inline-block text-xs text-brand-deep underline">Open post</Link>
                  </>
                ) : (
                  <div className="flex items-center gap-2"><Avatar user={r.target} size={32} /><Link to={`/u/${r.target.username}`} className="font-semibold hover:underline">{r.target.name} @{r.target.username}</Link>{r.target.status === 'suspended' && <span className="chip">suspended</span>}</div>
                )}
              </div>
              {r.status !== 'open' ? <p className="mt-2 text-xs text-muted">{r.status} by @{r.resolvedBy?.username}: {r.resolution}</p> : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.targetType === 'post' && r.target && <button className="btn-danger" onClick={() => setPending({ report: r, action: 'remove_content' })}>Remove post</button>}
                  {r.target && <button className="btn-ghost text-rose" onClick={() => setPending({ report: r, action: 'suspend_user' })}>Suspend {r.targetType === 'post' ? 'author' : 'user'}</button>}
                  <button className="btn-ghost" onClick={() => setPending({ report: r, action: 'dismiss' })}>Dismiss</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <LoadMore hasMore={hasMore} loading={loading} onClick={loadMore} />
      {pending && (
        <ConfirmDialog title={`${LABEL[pending.action]}?`} confirmLabel={LABEL[pending.action]} busy={busy} onConfirm={run} onClose={() => { setPending(null); setNote(''); }}
          message={<><span>This closes the report. Add a note for the record (optional).</span><input className="input mt-3" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" aria-label="Note" /></>} />
      )}
    </div>
  );
}

function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const { items, setItems, loading, error, hasMore, loadMore, reload } = usePaged('/admin/users', { q });
  useEffect(() => { const t = setTimeout(() => setQ(input.trim()), 350); return () => clearTimeout(t); }, [input]);

  const patch = async (u, body, okMsg) => {
    try { const { data } = await api.patch(`/admin/users/${u._id}`, body); setItems((l) => l.map((x) => (x._id === u._id ? data.user : x))); toast.success(okMsg); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <input className="input mb-3" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search by name, username or email" aria-label="Search users" />
      {error && !items.length ? <ErrorBox message={error} onRetry={reload} /> : loading && !items.length ? <Spinner /> : !items.length ? <Empty title="No users found" /> : (
        <ul className="space-y-2">
          {items.map((u) => {
            const self = u._id === me._id;
            const locked = self || (u.role !== 'user' && me.role !== 'admin');
            return (
              <li key={u._id} className="card flex flex-wrap items-center gap-3 p-3">
                <Avatar user={u} size={36} />
                <div className="min-w-0 flex-1"><Link to={`/u/${u.username}`} className="font-semibold hover:underline">{u.name}</Link> <span className="text-sm text-muted">@{u.username} · {u.email}</span></div>
                {u.status === 'suspended' && <span className="chip bg-rose/10 text-rose">suspended</span>}
                {me.role === 'admin' && !self ? (
                  <select aria-label={`Role for ${u.username}`} className="input w-auto" value={u.role} onChange={(e) => patch(u, { role: e.target.value }, `${u.username} is now ${e.target.value}`)}>
                    <option value="user">user</option><option value="moderator">moderator</option><option value="admin">admin</option>
                  </select>
                ) : <span className="chip">{u.role}</span>}
                {!locked && (u.status === 'active'
                  ? <button className="btn-ghost text-rose" onClick={() => patch(u, { status: 'suspended' }, `${u.username} suspended`)}>Suspend</button>
                  : <button className="btn-ghost" onClick={() => patch(u, { status: 'active' }, `${u.username} reactivated`)}>Reactivate</button>)}
              </li>
            );
          })}
        </ul>
      )}
      <LoadMore hasMore={hasMore} loading={loading} onClick={loadMore} />
    </div>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('reports');
  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">Moderation</h1>
      <div className="mb-4 flex border-b border-line" role="tablist">
        {[['reports', 'Reports'], ['users', 'Users'], ['overview', 'Overview']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'tab-active' : ''}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'reports' ? <Reports /> : tab === 'users' ? <Users /> : <Stats />}
    </div>
  );
}
