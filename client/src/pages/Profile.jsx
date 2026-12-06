import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Flag } from 'lucide-react';
import Avatar from '../components/Avatar';
import FollowButton from '../components/FollowButton';
import PostList from '../components/PostList';
import ReportModal from '../components/ReportModal';
import { ErrorBox, Spinner } from '../components/ui';
import usePaged from '../hooks/usePaged';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { username } = useParams();
  const { user: me } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [report, setReport] = useState(false);
  const feed = usePaged(`/users/${username}/posts`);

  useEffect(() => {
    setData(null); setError('');
    api.get(`/users/${username}`).then((r) => setData(r.data)).catch((e) => setError(e.response?.status === 404 ? `No one goes by @${username}.` : errMsg(e)));
  }, [username]);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Spinner />;
  const { user, stats, isFollowing } = data;
  const isMe = user._id === me._id;

  return (
    <div>
      <section className="card p-5">
        <div className="flex items-start gap-4">
          <Avatar user={user} size={80} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">{user.name}</h1>
            <p className="text-sm text-muted">@{user.username}{user.role !== 'user' && <span className="chip ml-2">{user.role}</span>}{user.status === 'suspended' && <span className="chip ml-2 bg-rose/10 text-rose">suspended</span>}</p>
            {user.bio && <p className="mt-2 text-sm">{user.bio}</p>}
            {user.interests?.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{user.interests.map((i) => <span key={i} className="chip">{i}</span>)}</div>}
          </div>
          <div className="flex shrink-0 gap-2">
            {isMe ? <Link to="/settings" className="btn-ghost">Edit profile</Link> : (
              <>
                <FollowButton username={user.username} isFollowing={isFollowing} onChange={(v, followers) => setData({ ...data, isFollowing: v, stats: { ...stats, followers } })} />
                <button className="btn-ghost px-2.5" aria-label="Report user" onClick={() => setReport(true)}><Flag size={16} /></button>
              </>
            )}
          </div>
        </div>
        <div className="mt-4 flex gap-6 text-sm">
          <span><strong>{stats.posts}</strong> <span className="text-muted">posts</span></span>
          <Link to={`/u/${user.username}/followers`} className="hover:underline"><strong>{stats.followers}</strong> <span className="text-muted">followers</span></Link>
          <Link to={`/u/${user.username}/following`} className="hover:underline"><strong>{stats.following}</strong> <span className="text-muted">following</span></Link>
        </div>
      </section>
      <h2 className="mb-3 mt-5 text-lg font-bold">Posts</h2>
      <PostList feed={feed} emptyTitle={isMe ? "You haven't posted yet" : `${user.name} hasn't posted yet`} emptyHint={isMe ? 'Your first post is one tap away.' : 'Check back later.'} emptyAction={isMe && <Link to="/post/new" className="btn-primary">Write a post</Link>} />
      {report && <ReportModal targetType="user" targetId={user._id} onClose={() => setReport(false)} />}
    </div>
  );
}
