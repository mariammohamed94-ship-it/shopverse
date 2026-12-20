'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type User = { sub: string; name: string; email: string; role: string };
type Ctx = { user: User | null; token: string | null; ready: boolean; login: (t: string, u: User) => void; logout: () => void };
const AuthContext = createContext<Ctx>({ user: null, token: null, ready: false, login: () => {}, logout: () => {} });
export const useAuth = () => useContext(AuthContext);

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const t = localStorage.getItem('sv_token');
      const u = localStorage.getItem('sv_user');
      if (t && u) { setToken(t); setUser(JSON.parse(u)); }
    } catch {}
    setReady(true);
  }, []);

  const login = (t: string, u: User) => {
    localStorage.setItem('sv_token', t);
    localStorage.setItem('sv_user', JSON.stringify(u));
    document.cookie = `sv_token=${t}; path=/; max-age=43200; samesite=lax`; // readable by SSR pages
    setToken(t); setUser(u);
  };
  const logout = () => {
    localStorage.removeItem('sv_token'); localStorage.removeItem('sv_user');
    document.cookie = 'sv_token=; path=/; max-age=0';
    setToken(null); setUser(null);
  };
  return <AuthContext.Provider value={{ user, token, ready, login, logout }}>{children}</AuthContext.Provider>;
}
