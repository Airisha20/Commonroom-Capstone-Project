import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { Empty, ErrorBox, LoadMore, Spinner } from '../components/ui';
import usePaged from '../hooks/usePaged';
import api, { errMsg } from '../services/api';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../utils/time';

const TEXT = {
  like: () => 'liked your post',
  comment: () => 'commented on your post',
  follow: () => 'started following you',
  community_post: (n) => `posted in ${n.community?.name || 'a room'}`,
};
const refresh = () => window.dispatchEvent(new Event('cr:notifications'));

export default function Notifications() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();
  const { items, setItems, loading, error, hasMore, loadMore, reload } = usePaged('/notifications', unreadOnly ? { unread: 1 } : {});

  const mark = async (n, read) => {
    try {
      await api.patch(`/notifications/${n._id}/${read ? 'read' : 'unread'}`);
      setItems((l) => l.map((x) => (x._id === n._id ? { ...x, readAt: read ? new Date().toISOString() : null } : x)));
      refresh();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const open = async (n) => {
    if (!n.readAt) await mark(n, true);
    navigate(n.post ? `/post/${n.post._id}` : n.type === 'follow' ? `/u/${n.actor.username}` : '/home');
  };
  const markAll = async () => {
    try { await api.patch('/notifications/read-all'); setItems((l) => l.map((x) => ({ ...x, readAt: x.readAt || new Date().toISOString() }))); refresh(); toast.success('All caught up'); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <div className="flex gap-2"><button className="btn-ghost" onClick={() => setUnreadOnly((u) => !u)}>{unreadOnly ? 'Show all' : 'Unread only'}</button><button className="btn-ghost" onClick={markAll}>Mark all read</button></div>
      </div>
      {error && !items.length ? <ErrorBox message={error} onRetry={reload} /> : loading && !items.length ? <Spinner /> : !items.length ? (
        <Empty title={unreadOnly ? 'No unread notifications' : 'Nothing here yet'} hint="Likes, comments, new followers and room activity show up here." />
      ) : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n._id} className={`card flex items-center gap-3 p-3 ${n.readAt ? '' : 'border-brand/40 bg-brand-soft/40'}`}>
              <Link to={`/u/${n.actor?.username}`}><Avatar user={n.actor} size={36} /></Link>
              <button onClick={() => open(n)} className="min-w-0 flex-1 text-left cursor-pointer">
                <p className="text-sm"><strong>{n.actor?.name}</strong> {TEXT[n.type](n)}</p>
                {n.post?.text && <p className="truncate text-sm text-muted">{n.post.text}</p>}
                <p className="text-xs text-muted">{timeAgo(n.createdAt)}</p>
              </button>
              <button onClick={() => mark(n, !n.readAt)} className="shrink-0 text-xs font-medium text-muted hover:text-ink cursor-pointer">{n.readAt ? 'Mark unread' : 'Mark read'}</button>
            </li>
          ))}
        </ul>
      )}
      <LoadMore hasMore={hasMore} loading={loading} onClick={loadMore} />
    </div>
  );
}
