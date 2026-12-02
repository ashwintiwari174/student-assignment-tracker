export function AuthCard({ title, subtitle, children, footer, badge }) {
  return (
    <div className="animate-fade-up rounded-3xl border border-white/70 bg-white/80 p-6 shadow-lift backdrop-blur-xl sm:p-8">
      {badge ? (
        <span className="mb-4 inline-flex items-center rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700 ring-1 ring-inset ring-brand-100">
          {badge}
        </span>
      ) : null}
      <h2 className="font-display text-2xl font-bold tracking-tight text-ink-900">{title}</h2>
      {subtitle ? <p className="mt-1.5 text-sm text-ink-500">{subtitle}</p> : null}
      <div className="mt-6">{children}</div>
      {footer ? <div className="mt-6 border-t border-slate-100 pt-5 text-sm text-ink-500">{footer}</div> : null}
    </div>
  );
}
