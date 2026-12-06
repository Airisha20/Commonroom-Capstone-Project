import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PostList from '../components/PostList';
import PersonRow from '../components/PersonRow';
import { ConfirmDialog, Empty, ErrorBox, LoadMore, Spinner } from '../components/ui';
import { JoinButton } from './Rooms';
import usePaged from '../hooks/usePaged';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RoomDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('posts');
  const [confirm, setConfirm] = useState(false);
  const feed = usePaged('/posts', { community: slug }, tab === 'posts');
  const members = usePaged(`/communities/${slug}/members`, {}, tab === 'members');

  useEffect(() => {
    setRoom(null); setError('');
    api.get(`/communities/${slug}`).then((r) => setRoom(r.data.community)).catch((e) => setError(e.response?.status === 404 ? 'This room does not exist.' : errMsg(e)));
  }, [slug]);

  const del = async () => {
    try { await api.delete(`/communities/${slug}`); toast.success('Room deleted'); navigate('/rooms'); } catch (e) { toast.error(errMsg(e)); setConfirm(false); }
  };

  if (error) return <div><ErrorBox message={error} /><Link to="/rooms" className="btn-ghost mt-3">All rooms</Link></div>;
  if (!room) return <Spinner />;
  const canDelete = room.owner?._id === user._id || user.role === 'admin';

  return (
    <div>
      <section className="card overflow-hidden">
        <div className="h-3" style={{ background: room.color }} />
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div><h1 className="text-2xl font-bold">{room.name}</h1><p className="text-sm text-muted">{room.memberCount} {room.memberCount === 1 ? 'member' : 'members'} · started by <Link className="hover:underline" to={`/u/${room.owner?.username}`}>@{room.owner?.username}</Link></p></div>
            <JoinButton room={room} onChange={setRoom} />
          </div>
          <p className="mt-3 text-sm">{room.description}</p>
          {room.rules && <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold">House rules</summary><p className="mt-1 whitespace-pre-wrap text-muted">{room.rules}</p></details>}
          <div className="mt-4 flex gap-2">
            {room.isMember && <Link to={`/post/new?room=${room.slug}`} className="btn-primary">Post in this room</Link>}
            {canDelete && <button className="btn-ghost text-rose" onClick={() => setConfirm(true)}>Delete room</button>}
          </div>
        </div>
      </section>

      <div className="mb-3 mt-4 flex border-b border-line" role="tablist">
        {[['posts', 'Posts'], ['members', 'Members']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'tab-active' : ''}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'posts' ? (
        <PostList feed={feed} emptyTitle="No posts in this room yet" emptyHint={room.isMember ? 'Start the conversation.' : 'Join the room to post.'} />
      ) : members.error ? <ErrorBox message={members.error} /> : members.loading && !members.items.length ? <Spinner /> : !members.items.length ? <Empty title="No members" /> : (
        <div className="space-y-2">{members.items.map((m) => <PersonRow key={m._id} person={m} extra={m.roleInRoom === 'owner' ? 'owner' : null} />)}<LoadMore hasMore={members.hasMore} loading={members.loading} onClick={members.loadMore} /></div>
      )}
      {confirm && <ConfirmDialog title={`Delete ${room.name}?`} message="All posts in this room are deleted with it. You can't undo it." confirmLabel="Delete room" onConfirm={del} onClose={() => setConfirm(false)} />}
    </div>
  );
}
