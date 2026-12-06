import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import { ConfirmDialog, Empty, Spinner } from './ui';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../utils/time';

function Composer({ postId, parent, onAdded, onCancel, autoFocus }) {
  const toast = useToast();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!body.trim()) return toast.error('Write a comment first');
    setBusy(true);
    try {
      const { data } = await api.post(`/posts/${postId}/comments`, { body, parentComment: parent || undefined });
      setBody(''); onAdded(data.comment); onCancel?.();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input className="input" value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder={parent ? 'Write a reply…' : 'Add a comment…'} aria-label={parent ? 'Reply' : 'Comment'} autoFocus={autoFocus} />
      <button className="btn-primary" disabled={busy}>{busy ? '…' : parent ? 'Reply' : 'Comment'}</button>
      {onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>}
    </form>
  );
}

function Node({ c, tree, depth, postId, onAdded, onAskDelete }) {
  const { user } = useAuth();
  const [replying, setReplying] = useState(false);
  const canDelete = c.author?._id === user._id || ['moderator', 'admin'].includes(user.role);
  return (
    <li>
      <div className="flex gap-2.5">
        <Link to={`/u/${c.author?.username}`}><Avatar user={c.author} size={32} /></Link>
        <div className="min-w-0 flex-1">
          <p className="text-sm"><Link to={`/u/${c.author?.username}`} className="font-semibold hover:underline">{c.author?.name}</Link> <span className="text-muted">{timeAgo(c.createdAt)}</span></p>
          <p className="whitespace-pre-wrap break-words text-sm">{c.body}</p>
          <div className="mt-0.5 flex gap-3 text-xs font-medium text-muted">
            {depth < 3 && <button onClick={() => setReplying((r) => !r)} className="hover:text-ink cursor-pointer">Reply</button>}
            {canDelete && <button onClick={() => onAskDelete(c)} className="hover:text-rose cursor-pointer">Delete</button>}
          </div>
          {replying && <div className="mt-2"><Composer postId={postId} parent={c._id} autoFocus onAdded={onAdded} onCancel={() => setReplying(false)} /></div>}
        </div>
      </div>
      {tree[c._id] && (
        <ul className="ml-4 mt-3 space-y-3 border-l border-line pl-4">
          {tree[c._id].map((k) => <Node key={k._id} c={k} tree={tree} depth={depth + 1} postId={postId} onAdded={onAdded} onAskDelete={onAskDelete} />)}
        </ul>
      )}
    </li>
  );
}

export default function CommentSection({ postId, onCount }) {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get(`/posts/${postId}/comments`).then((r) => setItems(r.data.items)).catch((e) => { toast.error(errMsg(e)); setItems([]); }); }, [postId]); // eslint-disable-line
  useEffect(() => { if (items) onCount?.(items.length); }, [items]); // eslint-disable-line

  const tree = useMemo(() => {
    const t = {};
    (items || []).forEach((c) => { const k = c.parentComment || 'root'; (t[k] = t[k] || []).push(c); });
    return t;
  }, [items]);

  const del = async () => {
    setBusy(true);
    try {
      await api.delete(`/comments/${toDelete._id}`);
      // remove the comment and any replies beneath it
      const gone = new Set([toDelete._id]);
      let grew = true;
      while (grew) { grew = false; items.forEach((c) => { if (c.parentComment && gone.has(c.parentComment) && !gone.has(c._id)) { gone.add(c._id); grew = true; } }); }
      setItems((list) => list.filter((c) => !gone.has(c._id)));
      toast.success('Comment deleted'); setToDelete(null);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  if (!items) return <Spinner label="Loading comments" />;
  return (
    <section aria-label="Comments" className="card mt-3 p-4">
      <Composer postId={postId} onAdded={(c) => setItems((l) => [...l, c])} />
      {!tree.root ? <div className="mt-4"><Empty title="No comments yet" hint="Start the conversation." /></div> : (
        <ul className="mt-4 space-y-4">
          {tree.root.map((c) => <Node key={c._id} c={c} tree={tree} depth={0} postId={postId} onAdded={(n) => setItems((l) => [...l, n])} onAskDelete={setToDelete} />)}
        </ul>
      )}
      {toDelete && <ConfirmDialog title="Delete this comment?" message="Replies to it will be deleted too." onConfirm={del} onClose={() => setToDelete(null)} busy={busy} />}
    </section>
  );
}
