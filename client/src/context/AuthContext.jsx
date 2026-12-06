import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('cr_token'));

  const logout = useCallback(() => { localStorage.removeItem('cr_token'); setUser(null); }, []);

  useEffect(() => {
    if (!localStorage.getItem('cr_token')) return;
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(logout).finally(() => setLoading(false));
  }, [logout]);

  useEffect(() => { window.addEventListener('cr:logout', logout); return () => window.removeEventListener('cr:logout', logout); }, [logout]);

  const authenticate = async (path, body) => {
    const { data } = await api.post(path, body);
    localStorage.setItem('cr_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const value = {
    user, loading, setUser, logout,
    login: (identifier, password) => authenticate('/auth/login', { identifier, password }),
    register: (form) => authenticate('/auth/register', form),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
