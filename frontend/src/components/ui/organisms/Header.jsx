import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, UserRound } from 'lucide-react';
import { Avatar } from '../atoms/Avatar';
import { ApiStatusIndicator } from '../../../components/shared/ApiStatusIndicator';
import { useAuth } from '../../../hooks/useAuth';

export function Header({ nav = [], onOpenMobile }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  const profilePath = nav.find((item) => item.to.endsWith('/profile'))?.to;

  return (
    <header className="sticky top-0 z-30 border-b border-white/60 bg-white/70 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded-lg p-2 text-ink-500 transition hover:bg-slate-100 hover:text-ink-800 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1" />

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ApiStatusIndicator />

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 py-1 pl-1 pr-2.5 shadow-sm transition hover:border-slate-300"
            >
              <Avatar name={user?.name} size="sm" />
              <span className="hidden max-w-[10rem] truncate text-sm font-semibold text-ink-700 md:block">
                {user?.name}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-ink-400" aria-hidden="true" />
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 animate-fade-up overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lift"
              >
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-ink-900">{user?.name}</p>
                  <p className="truncate text-xs text-ink-500">{user?.profile?.email}</p>
                  <p className="mt-1 inline-flex rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-700">
                    {user?.role}
                  </p>
                </div>
                {profilePath ? (
                  <Link
                    to={profilePath}
                    role="menuitem"
                    className="flex items-center gap-2 px-4 py-2.5 text-sm text-ink-600 transition hover:bg-slate-50 hover:text-ink-900"
                  >
                    <UserRound className="h-4 w-4" /> My profile
                  </Link>
                ) : null}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    logout();
                    navigate('/login', { replace: true });
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
