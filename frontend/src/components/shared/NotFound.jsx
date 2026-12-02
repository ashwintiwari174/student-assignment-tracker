import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../ui/atoms/Button';
import { useAuth } from '../../hooks/useAuth';

export function NotFound() {
  const { session } = useAuth();
  const home = session?.role === 'LECTURER' ? '/lecturer' : session ? '/student' : '/login';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <span className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-glow">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="font-display text-5xl font-extrabold tracking-tight text-ink-900">404</p>
      <h1 className="mt-2 font-display text-xl font-semibold text-ink-800">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-500">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link to={home} className="mt-6">
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  );
}