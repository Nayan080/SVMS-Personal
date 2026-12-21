'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { adminSeed } from '@/data/adminSeed';
import type { AdminState } from '@/types/admin';
import { adminStorageKey } from '@/data/lanyard';
import { adminStorage } from './storage';

const Context = createContext<{ state: AdminState; update: (fn: (previous: AdminState) => AdminState, notice?: string) => boolean; notify: (message: string) => void; notice: string } | null>(null);

export function AdminStore({ children }: { children: ReactNode }) {
  const [state, setState] = useState(adminSeed);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    function readWorkspace() {
      try { setState(adminStorage.read()); } catch { setNotice('Saved workspace could not be loaded.'); }
      setReady(true);
    }
    function onStorage(event: StorageEvent) {
      if (event.storageArea === localStorage && (event.key === adminStorageKey || event.key === null)) readWorkspace();
    }
    const timer = setTimeout(readWorkspace, 0);
    window.addEventListener('storage', onStorage);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  function update(fn: (previous: AdminState) => AdminState, message?: string) {
    try {
      const next = fn(adminStorage.read());
      adminStorage.write(next);
      setState(next);
      if (message) setNotice(message);
      return true;
    } catch {
      setNotice('Unable to save. Browser storage may be full or unavailable.');
      return false;
    }
  }

  return <Context.Provider value={{ state, update, notify: setNotice, notice }}>
    {ready ? children : <p className="p-8">Loading workspace…</p>}
    {notice && <div role="status" className="admin-toast">{notice}</div>}
  </Context.Provider>;
}
export function useAdmin() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing admin store');
  return value;
}
