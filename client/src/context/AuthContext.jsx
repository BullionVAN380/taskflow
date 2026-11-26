import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useTheme } from './ThemeContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('taskflow_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await api.getMe();
      setUser(data.user);
      if (data.user?.theme) {
        setTheme(data.user.theme);
      }
    } catch {
      localStorage.removeItem('taskflow_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [setTheme]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const data = await api.login(credentials);
    localStorage.setItem('taskflow_token', data.token);
    setUser(data.user);
    if (data.user?.theme) {
      setTheme(data.user.theme);
    }
    return data.user;
  };

  const register = async (payload) => {
    const data = await api.register(payload);
    localStorage.setItem('taskflow_token', data.token);
    setUser(data.user);
    if (data.user?.theme) {
      setTheme(data.user.theme);
    }
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('taskflow_token');
    setUser(null);
  };

  const updateUser = (nextUser) => {
    setUser(nextUser);
    if (nextUser?.theme) {
      setTheme(nextUser.theme);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
