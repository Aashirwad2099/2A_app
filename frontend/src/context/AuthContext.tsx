import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { PublicUser } from '../types/api';

interface AuthState {
  user: PublicUser | null;
  accessToken: string | null;
  setSession: (user: PublicUser, accessToken: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

function readUser(): PublicUser | null {
  try {
    const raw = localStorage.getItem('user');
    return raw ? (JSON.parse(raw) as PublicUser) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() => readUser());
  const [accessToken, setAccessToken] = useState<string | null>(
    () => localStorage.getItem('accessToken'),
  );

  const value = useMemo<AuthState>(
    () => ({
      user,
      accessToken,
      setSession: (nextUser, token) => {
        localStorage.setItem('accessToken', token);
        localStorage.setItem('user', JSON.stringify(nextUser));
        setUser(nextUser);
        setAccessToken(token);
      },
      logout: () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        setUser(null);
        setAccessToken(null);
      },
    }),
    [user, accessToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
