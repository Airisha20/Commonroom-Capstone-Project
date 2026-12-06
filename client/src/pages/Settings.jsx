import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const welcome = useLocation().state?.welcome;
  const [form, setForm] = useState({ name: user.name, bio: user.bio || '', interests: (user.interests || []).join(', ') });
  const [avatar, setAvatar] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwError, setPwError] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Name cannot be empty.');
    if (avatar && avatar.size > 2 * 1024 * 1024) return setError('Photo must be under 2 MB.');
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (avatar) fd.append('avatar', avatar);
    setBusy(true); setError('');
    try { const { data } = await api.put('/users/me', fd); setUser(data.user); setAvatar(null); toast.success('Profile saved'); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (!pw.currentPassword) return setPwError('Enter your current password.');
    if (pw.newPassword.length < 8 || !/[A-Za-z]/.test(pw.newPassword) || !/\d/.test(pw.newPassword)) return setPwError('New password needs 8+ characters with a letter and a number.');
    try { await api.put('/auth/password', pw); setPw({ currentPassword: '', newPassword: '' }); setPwError(''); toast.success('Password updated'); }
    catch (err) { setPwError(errMsg(err)); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      {welcome && <p className="card border-brand/40 bg-brand-soft p-3 text-sm text-brand-deep">Welcome to Commonroom. Add a photo and a short bio so people know who you are.</p>}

      <form onSubmit={saveProfile} className="card space-y-3 p-5" noValidate>
        <h2 className="text-lg font-bold">Profile</h2>
        <div className="flex items-center gap-4">
          <Avatar user={avatar ? { ...user, avatarUrl: URL.createObjectURL(avatar) } : user} size={64} />
          <div><label htmlFor="avatar" className="label">Profile photo</label><input id="avatar" type="file" accept="image/*" onChange={(e) => setAvatar(e.target.files[0] || null)} className="text-sm" /></div>
        </div>
        <div><label htmlFor="name" className="label">Name</label><input id="name" className="input" maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><label htmlFor="bio" className="label">Bio</label><textarea id="bio" className="input" rows={2} maxLength={160} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /><p className="text-right text-xs text-muted">{form.bio.length}/160</p></div>
        <div><label htmlFor="interests" className="label">Interests</label><input id="interests" className="input" value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} placeholder="react, photography, chess" /><p className="mt-1 text-xs text-muted">Separate with commas. Up to 8.</p></div>
        {error && <p className="text-sm text-rose" role="alert">{error}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      </form>

      <form onSubmit={changePassword} className="card space-y-3 p-5" noValidate>
        <h2 className="text-lg font-bold">Change password</h2>
        <div><label htmlFor="cp" className="label">Current password</label><input id="cp" type="password" autoComplete="current-password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
        <div><label htmlFor="np" className="label">New password</label><input id="np" type="password" autoComplete="new-password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
        {pwError && <p className="text-sm text-rose" role="alert">{pwError}</p>}
        <button className="btn-primary">Update password</button>
      </form>

      <div className="card flex items-center justify-between p-5">
        <div><h2 className="text-lg font-bold">Log out</h2><p className="text-sm text-muted">You can log back in any time.</p></div>
        <button className="btn-ghost" onClick={() => { logout(); navigate('/'); }}>Log out</button>
      </div>
    </div>
  );
}
