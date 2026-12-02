import { GraduationCap } from 'lucide-react';
import { Spinner } from '../ui/atoms/Spinner';

export function LoadingScreen({ message = 'Loading your workspace…' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-slate-50">
      <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-glow">
        <GraduationCap className="h-7 w-7" aria-hidden="true" />
        <span className="absolute inset-0 -z-10 animate-ping rounded-2xl bg-brand-400/40" />
      </span>
      <div className="flex items-center gap-2 text-sm font-medium text-ink-500">
        <Spinner />
        {message}
      </div>
    </div>
  );
}
