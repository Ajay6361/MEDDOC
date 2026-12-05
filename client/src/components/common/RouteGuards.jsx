import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import StateBox from './StateBox.jsx';

// Client-side guards only improve the experience. Every protected API checks the role on the server.
export function RequireAuth({ children, roles, loginPath = '/login' }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <StateBox loading message="Checking your session..." />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`${loginPath}?next=${next}`} replace />;
  }
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export const STAFF_ROLES = ['admin', 'pharmacist'];
