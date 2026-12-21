'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { adminSeed } from '@/data/adminSeed';
import type { AdminState } from '@/types/admin';
import { adminStorage } from './storage';

const Context = createContext<{ state: AdminState; update: (fn: (previous: AdminState) => AdminState, notice?: string) => void; notify: (message: string) => void } | null>(null);

export function AdminStore({ children }: { children: ReactNode }) {
  const [state, setState] = useState(adminSeed);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
      try { setState(adminStorage.read()); } catch { setNotice('Saved workspace could not be loaded.'); }
      setReady(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  function update(fn: (previous: AdminState) => AdminState, message?: string) {
    const next = fn(state);
    try {
      adminStorage.write(next);
      setState(next);
      if (message) setNotice(message);
    } catch {
      setNotice('Unable to save. Browser storage may be full or unavailable.');
    }
  }

  return <Context.Provider value={{ state, update, notify: setNotice }}>
    {ready ? children : <p className="p-8">Loading workspace…</p>}
    {notice && <div role="status" className="admin-toast">{notice}</div>}
  </Context.Provider>;
}
export function useAdmin() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing admin store');
  return value;
}
