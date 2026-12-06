import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function Landing() {
  const [rooms, setRooms] = useState(null);
  useEffect(() => { api.get('/communities', { params: { limit: 4 } }).then((r) => setRooms(r.data.items)).catch(() => setRooms([])); }, []);

  return (
    <div className="mx-auto max-w-5xl px-4">
      <header className="flex items-center justify-between py-5">
        <span className="font-display text-2xl font-extrabold text-brand-deep">Commonroom</span>
        <nav className="flex gap-2"><Link to="/login" className="btn-ghost">Log in</Link><Link to="/register" className="btn-primary">Join</Link></nav>
      </header>

      <section className="grid items-center gap-10 py-12 md:grid-cols-2 md:py-20">
        <div>
          <h1 className="text-5xl font-extrabold leading-[1.05] text-ink sm:text-6xl">Find the room where your people are talking.</h1>
          <p className="mt-5 max-w-md text-lg text-muted">Follow friends, join rooms around what you love, and post to the people who actually want to hear it.</p>
          <div className="mt-7 flex gap-3"><Link to="/register" className="btn-primary px-6 py-3 text-base">Create your account</Link><Link to="/login" className="btn-ghost px-6 py-3 text-base">Log in</Link></div>
        </div>
        <div aria-label="Rooms people are in">
          <p className="mb-3 text-sm font-semibold text-muted">Rooms open right now</p>
          <div className="space-y-3">
            {rooms === null && <div className="card h-24 animate-pulse" />}
            {rooms?.length === 0 && <div className="card p-5 text-sm text-muted">No rooms yet. Join and start the first one.</div>}
            {rooms?.map((r) => (
              <div key={r._id} className="card flex overflow-hidden">
                <div className="w-2 shrink-0" style={{ background: r.color }} />
                <div className="p-4">
                  <p className="font-display text-lg font-bold">{r.name}</p>
                  <p className="text-sm text-muted">{r.description}</p>
                  <p className="mt-1 text-xs font-medium text-muted">{r.memberCount} {r.memberCount === 1 ? 'member' : 'members'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 border-t border-line py-10 sm:grid-cols-3">
        {[['Post and be heard', 'Share text and photos. Likes, comments and replies show up as they happen.'], ['Rooms with rules', 'Every room has its own feed, member list and house rules.'], ['A calmer feed', 'Reports go to real moderators, and spam gets caught before it spreads.']].map(([t, d]) => (
          <div key={t}><h2 className="text-lg font-bold">{t}</h2><p className="mt-1 text-sm text-muted">{d}</p></div>
        ))}
      </section>
    </div>
  );
}
