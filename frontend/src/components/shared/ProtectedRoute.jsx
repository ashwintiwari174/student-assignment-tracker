import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { LoadingScreen } from './LoadingScreen';

export function ProtectedRoute({ role }) {
  const { session, initializing, role: userRole } = useAuth();
  const location = useLocation();

  if (initializing) return <LoadingScreen message="Restoring your session…" />;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && userRole !== role) {
    return <Navigate to={userRole === 'LECTURER' ? '/lecturer' : '/student'} replace />;
  }
  return <Outlet />;
}
