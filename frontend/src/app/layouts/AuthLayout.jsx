import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-50">
      <div className="pointer-events-none absolute inset-0 bg-aurora opacity-70" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-300/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-fuchsia-300/25 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto grid min-h-screen max-w-6xl items-stretch gap-0 px-4 py-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8 lg:py-10">
        <section className="hidden overflow-hidden rounded-3xl bg-sidebar-gradient p-10 text-white shadow-lift lg:flex lg:flex-col">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                <path d="M2 8.5 12 4l10 4.5L12 13 2 8.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                <path d="M6 10.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <p className="font-display text-sm font-bold tracking-tight">Student Assignment Tracker</p>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-indigo-200/80">Academic workspace</p>
            </div>
          </div>

          <div className="my-auto max-w-md">
            <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
              Deadlines, submissions, and grades — in one calm workspace.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-indigo-100/80">
              A focused academic portal built on your existing FastAPI backend. No noise, just the
              work that matters.
            </p>

            <div className="mt-9 space-y-3">
              {[
                ['Deadline clarity', 'See every published assignment and what is due next.'],
                ['Submission tracking', 'Track submitted work and its grading status end to end.'],
                ['Role-based views', 'Separate, purpose-built dashboards for students and lecturers.'],
              ].map(([title, copy]) => (
                <div key={title} className="flex gap-3 rounded-2xl bg-white/5 p-3.5 ring-1 ring-white/10">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="text-xs text-indigo-100/70">{copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-indigo-200/60">
            Frontend for the Student Assignment Tracker API · identity-only session (no JWT yet)
          </p>
        </section>

        <section className="flex items-center justify-center">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </section>
      </div>
    </div>
  );
}
