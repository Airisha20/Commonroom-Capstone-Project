import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="text-5xl font-extrabold text-brand-deep">404</h1>
      <p className="mt-2 text-lg font-semibold">This page doesn't exist</p>
      <p className="mt-1 text-sm text-muted">The link may be broken, or the post or room was removed.</p>
      <Link to="/" className="btn-primary mt-5">Back to Commonroom</Link>
    </div>
  );
}
