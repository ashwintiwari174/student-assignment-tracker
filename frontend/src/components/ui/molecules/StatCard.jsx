import { cn } from '../../../utils/cn';

const tones = {
  brand: 'from-brand-500/15 to-violet-500/10 text-brand-700',
  success: 'from-emerald-500/15 to-teal-500/10 text-emerald-700',
  warning: 'from-amber-500/20 to-orange-500/10 text-amber-700',
  danger: 'from-rose-500/15 to-red-500/10 text-rose-700',
  info: 'from-sky-500/15 to-cyan-500/10 text-sky-700',
  neutral: 'from-slate-500/15 to-slate-400/10 text-ink-700',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'brand', className }) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift',
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-6 -top-10 h-24 w-24 rounded-full bg-gradient-to-br from-brand-100/70 to-violet-100/40 blur-2xl transition-opacity group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-ink-900">{value}</p>
          {hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
        </div>
        {Icon ? (
          <span
            className={cn(
              'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ring-white/60',
              tones[tone],
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        ) : null}
      </div>
    </div>
  );
}
