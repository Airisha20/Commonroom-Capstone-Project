import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Link2, MoreHorizontal, Pencil, Trash2, Flag } from 'lucide-react';
import Avatar from './Avatar';
import ReportModal from './ReportModal';
import { ConfirmDialog } from './ui';
import api, { errMsg, media } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../utils/time';

export default function PostCard({ post, onChange, onDelete, detail = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [report, setReport] = useState(false);
  const [busy, setBusy] = useState(false);
  const mine = post.author?._id === user._id;
  const staff = ['moderator', 'admin'].includes(user.role);

  // Optimistic like/bookmark: update right away, roll back if the server says no.
  const toggle = async (field, countField, path) => {
    const on = !post[field];
    onChange({ ...post, [field]: on, ...(countField ? { [countField]: post[countField] + (on ? 1 : -1) } : {}) });
    try { await (on ? api.post(path) : api.delete(path)); }
    catch (e) { onChange(post); toast.error(errMsg(e)); }
  };

  const share = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/post/${post._id}`); toast.success('Link copied'); }
    catch { toast.error('Could not copy the link'); }
  };

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/posts/${post._id}`); toast.success('Post deleted'); setConfirm(false); onDelete?.(post._id); if (detail) navigate('/home'); }
    catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };

  const act = 'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-muted hover:bg-paper cursor-pointer';
  return (
    <article className="card p-4">
      <header className="flex items-start gap-3">
        <Link to={`/u/${post.author?.username}`}><Avatar user={post.author} /></Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <Link to={`/u/${post.author?.username}`} className="font-semibold hover:underline">{post.author?.name}</Link>
            <span className="text-sm text-muted">@{post.author?.username}</span>
            <Link to={`/post/${post._id}`} className="text-sm text-muted hover:underline">{timeAgo(post.createdAt)}{post.edited && ' (edited)'}</Link>
          </div>
          {post.community && (
            <Link to={`/rooms/${post.community.slug}`} className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
              <span className="h-2 w-2 rounded-full" style={{ background: post.community.color }} />in {post.community.name}
            </Link>
          )}
        </div>
        <div className="relative">
          <button onClick={() => setMenu((m) => !m)} aria-label="Post options" aria-expanded={menu} className="rounded-lg p-1.5 text-muted hover:bg-paper cursor-pointer"><MoreHorizontal size={18} /></button>
          {menu && (
            <div className="absolute right-0 z-10 mt-1 w-40 rounded-lg border border-line bg-white py-1 text-sm shadow-lg" onMouseLeave={() => setMenu(false)}>
              {mine && <Link to={`/post/${post._id}/edit`} className="flex items-center gap-2 px-3 py-2 hover:bg-paper"><Pencil size={15} />Edit</Link>}
              {(mine || staff) && <button onClick={() => { setMenu(false); setConfirm(true); }} className="flex w-full items-center gap-2 px-3 py-2 text-rose hover:bg-paper cursor-pointer"><Trash2 size={15} />Delete</button>}
              {!mine && <button onClick={() => { setMenu(false); setReport(true); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-paper cursor-pointer"><Flag size={15} />Report</button>}
            </div>
          )}
        </div>
      </header>

      {post.text && <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{post.text}</p>}
      {post.mediaUrl && <img src={media(post.mediaUrl)} alt="Attached to this post" loading="lazy" className="mt-3 max-h-[28rem] w-full rounded-lg border border-line object-cover" />}

      <footer className="mt-3 flex items-center gap-1 border-t border-line pt-2">
        <button onClick={() => toggle('liked', 'likeCount', `/posts/${post._id}/like`)} aria-pressed={post.liked} aria-label="Like" className={`${act} ${post.liked ? 'text-rose' : ''}`}>
          <Heart size={18} fill={post.liked ? 'currentColor' : 'none'} />{post.likeCount}
        </button>
        <Link to={`/post/${post._id}`} aria-label="Comments" className={act}><MessageCircle size={18} />{post.commentCount}</Link>
        <button onClick={() => toggle('bookmarked', null, `/posts/${post._id}/bookmark`)} aria-pressed={post.bookmarked} aria-label="Save" className={`${act} ${post.bookmarked ? 'text-brand' : ''}`}>
          <Bookmark size={18} fill={post.bookmarked ? 'currentColor' : 'none'} />
        </button>
        <button onClick={share} aria-label="Copy link" className={`${act} ml-auto`}><Link2 size={18} /></button>
      </footer>

      {confirm && <ConfirmDialog title="Delete this post?" message="This also removes its comments and likes. You can't undo it." onConfirm={remove} onClose={() => setConfirm(false)} busy={busy} />}
      {report && <ReportModal targetType="post" targetId={post._id} onClose={() => setReport(false)} />}
    </article>
  );
}
