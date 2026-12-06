import { Link } from 'react-router-dom';
import PostList from '../components/PostList';
import usePaged from '../hooks/usePaged';

export default function Saved() {
  const feed = usePaged('/posts/saved');
  // Unsaving a post removes it from this list.
  const patched = { ...feed, setItems: (fn) => feed.setItems((l) => fn(l).filter((p) => p.bookmarked !== false)) };
  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">Saved posts</h1>
      <PostList feed={patched} emptyTitle="Nothing saved yet" emptyHint="Tap the bookmark on any post to keep it here." emptyAction={<Link to="/home" className="btn-primary">Browse posts</Link>} />
    </div>
  );
}
