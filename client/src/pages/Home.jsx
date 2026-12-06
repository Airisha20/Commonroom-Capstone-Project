import { useState } from 'react';
import { Link } from 'react-router-dom';
import PostList from '../components/PostList';
import usePaged from '../hooks/usePaged';

export default function Home() {
  const [scope, setScope] = useState('following');
  const feed = usePaged('/posts', { scope });
  return (
    <div>
      <div className="mb-3 flex border-b border-line" role="tablist">
        {[['following', 'Following'], ['latest', 'Latest']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={scope === k} className={`tab ${scope === k ? 'tab-active' : ''}`} onClick={() => setScope(k)}>{l}</button>
        ))}
      </div>
      <PostList feed={feed}
        emptyTitle={scope === 'following' ? 'Your feed is quiet' : 'No posts yet'}
        emptyHint={scope === 'following' ? 'Follow people or write the first post. Posts from people you follow show up here.' : 'Be the first to post.'}
        emptyAction={<div className="flex justify-center gap-2"><Link to="/post/new" className="btn-primary">Write a post</Link><Link to="/discover" className="btn-ghost">Find people</Link></div>} />
    </div>
  );
}
