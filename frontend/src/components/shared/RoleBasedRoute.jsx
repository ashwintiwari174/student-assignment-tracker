import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

/**
 * Renders children only for the given role. This is a convenience guard for
 * UI navigation — it is NOT backend authorization (the API has no tokens).
 */
export function RoleBasedRoute({ role, children }) {
  const { session, role: userRole } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  if (userRole !== role) {
    return <Navigate to={userRole === 'LECTURER' ? '/lecturer' : '/student'} replace />;
  }
  return children;
}
