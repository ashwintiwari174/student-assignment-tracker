import { GraduationCap, LogOut, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../../utils/cn';
import { Avatar } from '../atoms/Avatar';
import { useAuth } from '../../../hooks/useAuth';
import { appConfig } from '../../../config/appConfig';

export function Sidebar({ nav, collapsed, onToggle, mobileOpen, onClose, roleLabel }) {
  const { user, logout } = useAuth();

  const content = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pb-6 pt-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
            <GraduationCap className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold tracking-tight text-white">
                {appConfig.shortName}
              </p>
              <p className="truncate text-[11px] font-medium uppercase tracking-[0.16em] text-indigo-200/80">
                {roleLabel}
              </p>
            </div>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-3">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-white/15 text-white shadow-inner ring-1 ring-white/15'
                    : 'text-indigo-100/75 hover:bg-white/10 hover:text-white',
                  collapsed && 'justify-center px-2',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-white' : 'text-indigo-200/80')}
                    aria-hidden="true"
                  />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  {!collapsed && item.badge ? (
                    <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-white/10 p-3">
        <div
          className={cn(
            'flex items-center gap-3 rounded-xl bg-white/5 p-2.5 ring-1 ring-white/10',
            collapsed && 'justify-center',
          )}
        >
          <Avatar name={user?.name} size="sm" className="ring-white/20" />
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
              <p className="truncate text-[11px] text-indigo-200/70">{user?.profile?.email || roleLabel}</p>
            </div>
          ) : null}
          {!collapsed ? (
            <button
              type="button"
              onClick={logout}
              className="rounded-lg p-1.5 text-indigo-200/80 transition hover:bg-white/10 hover:text-white"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="mt-2 hidden w-full items-center justify-center gap-2 rounded-lg py-2 text-[11px] font-medium text-indigo-200/70 transition hover:bg-white/10 hover:text-white lg:flex"
        >
          {collapsed ? 'Expand' : 'Collapse'}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close navigation overlay"
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 overflow-hidden bg-sidebar-gradient text-white shadow-2xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          collapsed ? 'lg:w-20' : 'lg:w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="pointer-events-none absolute -left-16 top-1/3 h-48 w-48 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-24 h-48 w-48 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="relative flex h-full flex-col">{content}</div>
      </aside>
    </>
  );
}
