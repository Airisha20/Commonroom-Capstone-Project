import { Link, Navigate, useParams } from 'react-router-dom';
import PersonRow from '../components/PersonRow';
import { Empty, ErrorBox, LoadMore, Spinner } from '../components/ui';
import usePaged from '../hooks/usePaged';

export default function FollowList() {
  const { username, tab } = useParams();
  const valid = ['followers', 'following'].includes(tab);
  const feed = usePaged(`/users/${username}/${tab}`, {}, valid);
  if (!valid) return <Navigate to="/404" replace />;
  const { items, loading, error, hasMore, loadMore, reload } = feed;

  return (
    <div>
      <Link to={`/u/${username}`} className="text-sm text-muted hover:underline">← @{username}</Link>
      <div className="mb-3 mt-1 flex border-b border-line">
        {['followers', 'following'].map((t) => <Link key={t} to={`/u/${username}/${t}`} className={`tab capitalize ${tab === t ? 'tab-active' : ''}`}>{t}</Link>)}
      </div>
      {error && !items.length ? <ErrorBox message={error} onRetry={reload} /> : loading && !items.length ? <Spinner /> : !items.length ? (
        <Empty title={tab === 'followers' ? 'No followers yet' : 'Not following anyone yet'} />
      ) : (
        <div className="space-y-2">{items.map((p) => <PersonRow key={p._id} person={p} />)}<LoadMore hasMore={hasMore} loading={loading} onClick={loadMore} /></div>
      )}
    </div>
  );
}
