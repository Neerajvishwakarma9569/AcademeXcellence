import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import './CSS/AuthContext.css';

const TOKEN_KEY = 'attendflow_token';
const THEME_KEY = 'attendflow_theme';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const AuthContext = createContext(null);

const getDefaultRouteForRole = (role) => {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/superadmin/dashboard';
    case 'ORG_ADMIN':
      return '/organization/dashboard';
    case 'TEACHER':
      return '/teacher/dashboard';
    case 'PARENT':
      return '/parent/dashboard';
    default:
      return '/login';
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(Boolean(sessionStorage.getItem(TOKEN_KEY)));
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'light');

  // Remove any legacy shared localStorage token so every new browser tab starts at /login
  useEffect(() => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const clearSession = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage access errors
    }
    setToken(null);
    setUser(null);
    setOrganization(null);
  }, []);

  const saveSession = useCallback((nextToken, nextUser, nextOrg = null) => {
    sessionStorage.setItem(TOKEN_KEY, nextToken);
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage access errors
    }
    setToken(nextToken);
    setUser(nextUser);
    setOrganization(nextOrg);
  }, []);

  const refreshMe = useCallback(async () => {
    const storedToken = sessionStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      clearSession();
      setLoading(false);
      return null;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setOrganization(data.organization || null);
      setToken(storedToken);
      return data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    const responseInterceptor = api.interceptors.response.use(
      (res) => res,
      (error) => {
        if (error.response?.status === 401 && sessionStorage.getItem(TOKEN_KEY)) {
          const url = error.config?.url || '';
          if (!url.includes('/auth/login') && !url.includes('/auth/reset-password')) {
            clearSession();
          }
        }
        return Promise.reject(error);
      }
    );
    return () => api.interceptors.response.eject(responseInterceptor);
  }, [clearSession]);

  const login = useCallback(
    async ({ email, identifier, password, expectedRole }) => {
      const isParent = expectedRole === 'PARENT';
      const endpoint = isParent ? '/parent/login' : '/auth/login';
      const payload = isParent
        ? { identifier: identifier || email, password }
        : expectedRole
          ? { email, password, expectedRole }
          : { email, password };
      const { data } = await api.post(endpoint, payload);
      if (expectedRole && data.user?.role !== expectedRole) {
        const mismatchError = new Error(
          'This account does not match the selected login portal. Please select the correct role tab.'
        );
        mismatchError.response = {
          status: 403,
          data: { message: mismatchError.message },
        };
        throw mismatchError;
      }
      saveSession(data.token, data.user, data.organization || null);
      return data;
    },
    [saveSession]
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/register', payload);
      saveSession(data.token, data.user, data.organization || null);
      return data;
    },
    [saveSession]
  );

  const setupSuperAdmin = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/setup-super-admin', payload);
      saveSession(data.token, data.user, null);
      return data;
    },
    [saveSession]
  );

  const logout = useCallback(async () => {
    try {
      if (sessionStorage.getItem(TOKEN_KEY)) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore network error during logout cleanup
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const forgotPassword = useCallback(async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  }, []);

  const resetPassword = useCallback(async ({ token: resetToken, password }) => {
    const { data } = await api.post('/auth/reset-password', {
      token: resetToken,
      password,
    });
    return data;
  }, []);

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    const { data } = await api.put('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    if (data.token) {
      sessionStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
    }
    return data;
  }, []);

  const value = useMemo(
    () => ({
      api,
      token,
      user,
      organization,
      loading,
      isAuthenticated: Boolean(token && user),
      theme,
      toggleTheme,
      getDefaultRouteForRole,
      login,
      register,
      setupSuperAdmin,
      logout,
      refreshMe,
      forgotPassword,
      resetPassword,
      changePassword,
      setOrganization,
    }),
    [
      token,
      user,
      organization,
      loading,
      theme,
      toggleTheme,
      login,
      register,
      setupSuperAdmin,
      logout,
      refreshMe,
      forgotPassword,
      resetPassword,
      changePassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
};

export { api, getDefaultRouteForRole };
export default AuthContext;
