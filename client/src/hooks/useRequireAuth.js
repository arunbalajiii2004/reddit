import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

// Returns check(reason): true when logged in, otherwise sends the user to log in and returns false.
export function useRequireAuth() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  return useCallback((reason = 'continue') => {
    if (user) return true;
    toast(`Log in to ${reason}.`, { tone: 'info' });
    navigate('/login', { state: { from: location.pathname + location.search } });
    return false;
  }, [user, navigate, location, toast]);
}
