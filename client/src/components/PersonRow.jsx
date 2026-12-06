import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import FollowButton from './FollowButton';

export default function PersonRow({ person, extra }) {
  const [p, setP] = useState(person);
  return (
    <div className="card flex items-center gap-3 p-3">
      <Link to={`/u/${p.username}`}><Avatar user={p} /></Link>
      <div className="min-w-0 flex-1">
        <Link to={`/u/${p.username}`} className="font-semibold hover:underline">{p.name}</Link>
        <span className="ml-2 text-sm text-muted">@{p.username}</span>
        {extra && <span className="chip ml-2">{extra}</span>}
        {p.bio && <p className="truncate text-sm text-muted">{p.bio}</p>}
      </div>
      {p.isFollowing !== undefined && !p.isMe && <FollowButton username={p.username} isFollowing={p.isFollowing} onChange={(v) => setP({ ...p, isFollowing: v })} />}
    </div>
  );
}
