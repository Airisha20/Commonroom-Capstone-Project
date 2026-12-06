import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Link to="/" className="mb-6 font-display text-2xl font-extrabold text-brand-deep">Commonroom</Link>
      <div className="card p-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mb-5 mt-1 text-sm text-muted">{subtitle}</p>
        {children}
      </div>
      <p className="mt-4 text-center text-sm text-muted">{footer}</p>
    </div>
  );
}
const Field = ({ id, label, error, ...props }) => (
  <div>
    <label htmlFor={id} className="label">{label}</label>
    <input id={id} className={`input ${error ? 'border-rose' : ''}`} aria-invalid={!!error} {...props} />
    {error && <p className="mt-1 text-xs text-rose">{error}</p>}
  </div>
);

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/home';
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.identifier.trim()) errs.identifier = 'Enter your email or username';
    if (!form.password) errs.password = 'Enter your password';
    setErrors(errs); setError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await login(form.identifier, form.password); navigate(from, { replace: true }); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Shell title="Welcome back" subtitle="Log in to see what your rooms are talking about." footer={<>New here? <Link className="font-semibold text-brand-deep underline" to="/register">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field id="identifier" label="Email or username" value={form.identifier} error={errors.identifier} autoComplete="username" onChange={(e) => setForm({ ...form, identifier: e.target.value })} />
        <Field id="password" label="Password" type="password" value={form.password} error={errors.password} autoComplete="current-password" onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p className="rounded-lg bg-rose/10 px-3 py-2 text-sm text-rose" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </Shell>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Enter your name';
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(form.username)) errs.username = '3-20 characters: letters, numbers or underscore';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email address';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) errs.password = 'At least 8 characters, with a letter and a number';
    setErrors(errs); setError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await register(form); navigate('/settings', { replace: true, state: { welcome: true } }); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Shell title="Join Commonroom" subtitle="Pick a username and find your people." footer={<>Already a member? <Link className="font-semibold text-brand-deep underline" to="/login">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field id="name" label="Name" value={form.name} error={errors.name} autoComplete="name" onChange={set('name')} />
        <Field id="username" label="Username" value={form.username} error={errors.username} autoComplete="username" onChange={set('username')} />
        <Field id="email" label="Email" type="email" value={form.email} error={errors.email} autoComplete="email" onChange={set('email')} />
        <Field id="password" label="Password" type="password" value={form.password} error={errors.password} autoComplete="new-password" onChange={set('password')} />
        {error && <p className="rounded-lg bg-rose/10 px-3 py-2 text-sm text-rose" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </Shell>
  );
}
