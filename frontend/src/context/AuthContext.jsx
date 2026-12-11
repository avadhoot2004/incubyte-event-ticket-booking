import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiClient } from '../api/apiClient.js';
import { login as loginApi, register as registerApi } from '../api/authApi.js';

export const AUTH_STORAGE_KEY = 'incubyte_auth';

export const AuthContext = createContext(null);

function readPersistedAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return { token: null, user: null };
    }
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.token === 'string' &&
      parsed.token.length > 0 &&
      parsed.user &&
      typeof parsed.user === 'object' &&
      typeof parsed.user.role === 'string'
    ) {
      return { token: parsed.token, user: parsed.user };
    }
  } catch {
    // Ignore malformed persisted auth data and clear it below
  }
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
  return { token: null, user: null };
}

export function AuthProvider({ children }) {
  const initial = readPersistedAuth();
  const [token, setToken] = useState(initial.token);
  const [user, setUser] = useState(initial.user);
  const [isLoading] = useState(false);

  const tokenRef = useRef(initial.token);

  const clearSession = useCallback(() => {
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const persistAndSetSession = useCallback((authData) => {
    const nextToken = authData?.token ?? null;
    const nextUser = authData?.user ?? null;
    tokenRef.current = nextToken;
    setToken(nextToken);
    setUser(nextUser);
    try {
      if (nextToken && nextUser) {
        localStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({ token: nextToken, user: nextUser })
        );
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    apiClient.configure({
      getToken: () => tokenRef.current,
      onUnauthorized: clearSession,
    });
    return () => {
      apiClient.configure({
        getToken: () => null,
        onUnauthorized: null,
      });
    };
  }, [clearSession]);

  const login = useCallback(
    async (credentials) => {
      const data = await loginApi(credentials);
      persistAndSetSession(data);
      return data;
    },
    [persistAndSetSession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await registerApi(payload);
      persistAndSetSession(data);
      return data;
    },
    [persistAndSetSession]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, token, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
