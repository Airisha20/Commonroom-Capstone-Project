import PostCard from './PostCard';
import { Empty, ErrorBox, LoadMore, Spinner } from './ui';

// Renders the result of usePaged() as a feed of PostCards.
export default function PostList({ feed, emptyTitle, emptyHint, emptyAction }) {
  const { items, setItems, loading, error, hasMore, loadMore, reload } = feed;
  const update = (p) => setItems((list) => list.map((x) => (x._id === p._id ? p : x)));
  const drop = (id) => setItems((list) => list.filter((x) => x._id !== id));
  if (error && !items.length) return <ErrorBox message={error} onRetry={reload} />;
  if (loading && !items.length) return <Spinner label="Loading posts" />;
  if (!items.length) return <Empty title={emptyTitle} hint={emptyHint} action={emptyAction} />;
  return (
    <div className="space-y-3">
      {items.map((p) => <PostCard key={p._id} post={p} onChange={update} onDelete={drop} />)}
      {error && <ErrorBox message={error} />}
      <LoadMore hasMore={hasMore} loading={loading} onClick={loadMore} />
    </div>
  );
}
