import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { LoadingScreen } from './LoadingScreen';

export function GuestOnly() {
  const { session, initializing } = useAuth();
  if (initializing) return <LoadingScreen message="Checking your session…" />;
  if (session) {
    return <Navigate to={session.role === 'LECTURER' ? '/lecturer' : '/student'} replace />;
  }
  return <Outlet />;
}
