import { Navigate } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';

// eslint-disable-next-line react-refresh/only-export-components
export const homeFor = (role) => ({ user: '/user', doctor: '/doctor', admin: '/admin' }[role]);

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}
