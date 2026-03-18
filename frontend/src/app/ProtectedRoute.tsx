import type { ReactElement } from 'react';
import { Navigate } from 'react-router-dom';
import { getStoredToken } from '../utils/auth';

export function ProtectedRoute({ children }: { children: ReactElement }) {
  return getStoredToken() ? children : <Navigate to="/login" replace />;
}
