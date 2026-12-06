import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ImagePlus, X } from 'lucide-react';
import api, { errMsg, media } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/ui';

const MAX = 2000;

export default function PostEditor() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const fileRef = useRef(null);
  const [text, setText] = useState('');
  const [rooms, setRooms] = useState([]);
  const [communityId, setCommunityId] = useState('');
  const [file, setFile] = useState(null);
  const [existing, setExisting] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        if (editing) {
          const { data } = await api.get(`/posts/${id}`);
          setText(data.post.text); setExisting(data.post.mediaUrl);
        } else {
          const { data } = await api.get('/communities', { params: { mine: 1, limit: 50 } });
          setRooms(data.items);
          const want = data.items.find((r) => r.slug === params.get('room'));
          if (want) setCommunityId(want._id);
        }
      } catch (e) { toast.error(errMsg(e)); navigate('/home'); } finally { setLoading(false); }
    })();
  }, [id]); // eslint-disable-line

  const pick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(f.type)) return setError('Use a JPG, PNG, WEBP or GIF image.');
    if (f.size > 2 * 1024 * 1024) return setError('Image must be under 2 MB.');
    setError(''); setFile(f); setRemoveImage(false);
  };
  const preview = file ? URL.createObjectURL(file) : (!removeImage && existing ? media(existing) : null);

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file && (removeImage || !existing)) return setError('Write something or add an image.');
    if (text.length > MAX) return setError(`Posts can be up to ${MAX} characters.`);
    const fd = new FormData();
    fd.append('text', text);
    if (communityId) fd.append('communityId', communityId);
    if (file) fd.append('image', file);
    if (removeImage) fd.append('removeImage', 'true');
    setBusy(true); setError('');
    try {
      const { data } = editing ? await api.put(`/posts/${id}`, fd) : await api.post('/posts', fd);
      toast.success(editing ? 'Post updated' : 'Post published');
      navigate(`/post/${data.post._id}`);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  if (loading) return <Spinner />;
  return (
    <form onSubmit={submit} className="card p-4" noValidate>
      <h1 className="mb-3 text-2xl font-bold">{editing ? 'Edit post' : 'New post'}</h1>
      <label htmlFor="text" className="sr-only">Post text</label>
      <textarea id="text" className="input" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="What's on your mind?" />
      <p className={`mt-1 text-right text-xs ${text.length > MAX ? 'text-rose' : 'text-muted'}`}>{text.length}/{MAX}</p>

      {preview && (
        <div className="relative mt-2">
          <img src={preview} alt="Preview" className="max-h-72 w-full rounded-lg border border-line object-cover" />
          <button type="button" aria-label="Remove image" onClick={() => { setFile(null); setRemoveImage(true); if (fileRef.current) fileRef.current.value = ''; }} className="absolute right-2 top-2 rounded-full bg-ink/70 p-1 text-white cursor-pointer"><X size={16} /></button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" id="img" onChange={pick} />
        <label htmlFor="img" className="btn-ghost"><ImagePlus size={16} />{preview ? 'Change image' : 'Add image'}</label>
        {!editing && (
          <div className="flex items-center gap-2">
            <label htmlFor="room" className="text-sm text-muted">Post in</label>
            <select id="room" className="input w-auto" value={communityId} onChange={(e) => setCommunityId(e.target.value)}>
              <option value="">No room (public post)</option>
              {rooms.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
            </select>
          </div>
        )}
      </div>
      {error && <p className="mt-3 rounded-lg bg-rose/10 px-3 py-2 text-sm text-rose" role="alert">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Publish'}</button>
      </div>
    </form>
  );
}
