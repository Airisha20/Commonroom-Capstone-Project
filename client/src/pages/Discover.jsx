import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import PersonRow from '../components/PersonRow';
import PostList from '../components/PostList';
import { Empty, Spinner } from '../components/ui';
import usePaged from '../hooks/usePaged';
import api, { errMsg } from '../services/api';

export default function Discover() {
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('people');
  const [people, setPeople] = useState(null);
  const [error, setError] = useState('');
  const posts = usePaged('/posts', { q }, tab === 'posts' && !!q);

  // Wait 350 ms after typing stops before searching.
  useEffect(() => { const t = setTimeout(() => setQ(input.trim()), 350); return () => clearTimeout(t); }, [input]);

  useEffect(() => {
    if (tab !== 'people' || !q) { setPeople(null); return; }
    setError('');
    api.get('/users/search', { params: { q } }).then((r) => setPeople(r.data.items)).catch((e) => { setError(errMsg(e)); setPeople([]); });
  }, [q, tab]);

  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">Discover</h1>
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input pl-9" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search people or posts" aria-label="Search" />
      </div>
      <div className="mb-3 mt-2 flex border-b border-line" role="tablist">
        {[['people', 'People'], ['posts', 'Posts']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'tab-active' : ''}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {!q ? <Empty title="Search Commonroom" hint="Type a name, a @username, or a word from a post." /> : tab === 'posts' ? (
        <PostList feed={posts} emptyTitle={`No posts mention "${q}"`} emptyHint="Try a shorter or different word." />
      ) : people === null ? <Spinner label="Searching" /> : error ? <p className="text-sm text-rose">{error}</p> : people.length === 0 ? (
        <Empty title={`No one matches "${q}"`} hint="Check the spelling or try their @username." />
      ) : (
        <div className="space-y-2">{people.map((p) => <PersonRow key={p._id} person={{ ...p, isFollowing: undefined }} />)}</div>
      )}
    </div>
  );
}
