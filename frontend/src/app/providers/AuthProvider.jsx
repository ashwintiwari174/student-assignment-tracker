import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../../features/auth/services/authService';
import { authStorage } from '../../services/storage/authStorage';
import { ROLES } from '../../utils/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => authStorage.getSession());
  const [initializing, setInitializing] = useState(Boolean(authStorage.getSession()));

  const persist = useCallback((next) => {
    setSession(next);
    if (next) authStorage.setSession(next);
    else authStorage.clearSession();
  }, []);

  const logout = useCallback(() => {
    persist(null);
  }, [persist]);

  // Re-hydrate the profile so stale names/emails do not linger.
  useEffect(() => {
    if (!session?.user_id || !session?.role) {
      setInitializing(false);
      return undefined;
    }

    let active = true;
    authService
      .fetchProfile(session)
      .then((profile) => {
        if (!active) return;
        persist({ ...session, profile, name: profile?.name || session.name });
      })
      .catch((error) => {
        if (!active) return;
        // Only drop the session when the account no longer exists.
        if (error?.status === 404) logout();
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user_id, session?.role]);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      const next = {
        user_id: data.user_id,
        role: data.role,
        name: data.name,
        profile: null,
      };
      try {
        next.profile = await authService.fetchProfile(next);
        next.name = next.profile?.name || next.name;
      } catch {
        // Profile hydration is best-effort; login already succeeded.
      }
      persist(next);
      return next;
    },
    [persist],
  );

  const refreshProfile = useCallback(async () => {
    if (!session) return null;
    const profile = await authService.fetchProfile(session);
    persist({ ...session, profile, name: profile?.name || session.name });
    return profile;
  }, [session, persist]);

  const updateSessionName = useCallback(
    (name) => {
      if (!session) return;
      persist({ ...session, name, profile: { ...session.profile, name } });
    },
    [session, persist],
  );

  const value = useMemo(
    () => ({
      session,
      user: session,
      role: session?.role || null,
      profile: session?.profile || null,
      isStudent: session?.role === ROLES.STUDENT,
      isLecturer: session?.role === ROLES.LECTURER,
      initializing,
      login,
      logout,
      refreshProfile,
      updateSessionName,
    }),
    [session, initializing, login, logout, refreshProfile, updateSessionName],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuthContext must be used inside <AuthProvider>');
  return context;
}
