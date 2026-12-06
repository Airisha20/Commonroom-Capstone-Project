import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { Home, Search, Users, Bookmark, Bell, User, Settings, Shield, PenSquare, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

  // Poll the unread badge every 30 seconds.
  useEffect(() => {
    const load = () => api.get('/notifications/unread-count').then((r) => setUnread(r.data.count)).catch(() => {});
    load();
    const t = setInterval(load, 30000);
    window.addEventListener('cr:notifications', load);
    return () => { clearInterval(t); window.removeEventListener('cr:notifications', load); };
  }, []);

  const items = [
    { to: '/home', label: 'Home', icon: Home },
    { to: '/discover', label: 'Discover', icon: Search },
    { to: '/rooms', label: 'Rooms', icon: Users },
    { to: '/saved', label: 'Saved', icon: Bookmark },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
    { to: `/u/${user.username}`, label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];
  if (['moderator', 'admin'].includes(user.role)) items.push({ to: '/admin', label: 'Moderation', icon: Shield });

  const linkCls = ({ isActive }) => `relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-soft text-brand-deep' : 'text-muted hover:bg-white hover:text-ink'}`;
  const Badge = ({ n }) => n > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-rose px-1 text-center text-[10px] font-bold leading-4 text-white sm:static sm:ml-auto sm:px-1.5 sm:text-xs">{n > 99 ? '99+' : n}</span>;

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl gap-6 px-3 sm:px-4">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col py-6 sm:flex">
        <Link to="/home" className="mb-6 px-3 font-display text-2xl font-extrabold text-brand-deep">Commonroom</Link>
        <nav className="flex flex-col gap-1" aria-label="Main">
          {items.map(({ to, label, icon: Icon, badge }) => (
            <NavLink key={to} to={to} className={linkCls}><Icon size={18} />{label}<Badge n={badge} /></NavLink>
          ))}
        </nav>
        <Link to="/post/new" className="btn-primary mt-4"><PenSquare size={16} />New post</Link>
        <button onClick={() => { logout(); navigate('/'); }} className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-white hover:text-ink cursor-pointer"><LogOut size={18} />Log out</button>
      </aside>

      <main className="min-w-0 flex-1 py-4 pb-24 sm:py-6 sm:pb-6">
        <div className="mb-3 flex items-center justify-between sm:hidden">
          <Link to="/home" className="font-display text-xl font-extrabold text-brand-deep">Commonroom</Link>
          <Link to="/post/new" className="btn-primary px-3 py-1.5"><PenSquare size={15} />Post</Link>
        </div>
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-white px-1 py-1 sm:hidden" aria-label="Main mobile">
        {items.filter((i) => ['Home', 'Discover', 'Rooms', 'Notifications', 'Profile'].includes(i.label)).map(({ to, label, icon: Icon, badge }) => (
          <NavLink key={to} to={to} aria-label={label} className={({ isActive }) => `relative rounded-lg p-3 ${isActive ? 'text-brand' : 'text-muted'}`}><Icon size={22} /><Badge n={badge} /></NavLink>
        ))}
      </nav>
    </div>
  );
}
