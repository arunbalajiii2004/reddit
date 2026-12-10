import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/axiosInstance';
import { clearCache } from '../hooks/useFetch';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(() => !localStorage.getItem('token'));

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const onExpired = () => { clearCache(); setUser(null); };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const start = useCallback((data) => {
    localStorage.setItem('token', data.token);
    clearCache();
    setUser(data.user);
  }, []);

  const login = useCallback(async (username, password) => start((await api.post('/auth/login', { username, password })).data), [start]);
  const register = useCallback(async (form) => start((await api.post('/auth/register', form)).data), [start]);
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    clearCache();
    setUser(null);
  }, []);

  // Keep joined communities in one place, so every Join button and the nav agree.
  const setJoined = useCallback((group, joined) => {
    setUser((u) => {
      if (!u) return u;
      const rest = u.joinedGroups.filter((g) => g._id !== group._id);
      return { ...u, joinedGroups: joined ? [...rest, { _id: group._id, name: group.name, title: group.title, color: group.color }] : rest };
    });
  }, []);

  const updateUser = useCallback((patch) => setUser((u) => (u ? { ...u, ...patch } : u)), []);

  const value = useMemo(
    () => ({ user, ready, login, register, logout, setJoined, updateUser }),
    [user, ready, login, register, logout, setJoined, updateUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
