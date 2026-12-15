'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
export interface PlatformUser { id: string; username: string; name: string; role: 'SUPER_ADMIN' }
type PlatformContextValue = { user: PlatformUser | null; loading: boolean; login: (username: string, password: string) => Promise<void>; updateSession: (token: string, user: PlatformUser) => void; logout: () => void; request: <T>(path: string, method?: string, body?: unknown) => Promise<T> };
const Context = createContext<PlatformContextValue | null>(null);

function clearPlatform() {
  localStorage.removeItem('platformToken'); localStorage.removeItem('platformUser');
  document.cookie = 'platformToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
}

export function PlatformAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PlatformUser | null>(null);
  const [loading, setLoading] = useState(true);
  const updateSession = useCallback((token: string, profile: PlatformUser) => {
    localStorage.setItem('platformToken', token);
    localStorage.setItem('platformUser', JSON.stringify(profile));
    document.cookie = `platformToken=${encodeURIComponent(token)}; path=/; max-age=7200; SameSite=Lax`;
    setUser(profile);
  }, []);
  const request = useCallback(async <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    const token = localStorage.getItem('platformToken');
    const response = await fetch(`${API_BASE_URL}/api/super-admin${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    if (response.status === 401) { clearPlatform(); setUser(null); if (window.location.pathname.startsWith('/super-admin') && window.location.pathname !== '/super-admin/login') window.location.href = '/super-admin/login'; }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload?.error?.message || 'تعذر إتمام الطلب');
    return payload as T;
  }, []);
  const logout = useCallback(() => { clearPlatform(); setUser(null); window.location.href = '/super-admin/login'; }, []);
  const login = useCallback(async (username: string, password: string) => {
    const result = await request<{ token: string; user: PlatformUser }>('/login', 'POST', { username, password });
    localStorage.removeItem('token'); localStorage.removeItem('user');
    document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
    updateSession(result.token, result.user);
  }, [request, updateSession]);
  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('platformToken');
    if (!token) { setUser(null); setLoading(false); return; }
    request<PlatformUser>('/me').then((profile) => { if (active) { setUser(profile); localStorage.setItem('platformUser', JSON.stringify(profile)); } }).catch(() => { if (active) setUser(null); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request]);
  return <Context.Provider value={{ user, loading, login, updateSession, logout, request }}>{children}</Context.Provider>;
}

export function usePlatformAuth() { const value = useContext(Context); if (!value) throw new Error('usePlatformAuth must be used within PlatformAuthProvider'); return value; }
