'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { adminSeed } from '@/data/adminSeed';
import { adminContent, sharedContent, type Workspace, type WorkspaceMutation } from '@/lib/admin/content';
import type { AdminState } from '@/types/admin';
import { adminStorageKey } from '@/data/lanyard';
import { adminStorage } from './storage';
import { useAdminLeads } from './useAdminLeads';

type Store = {
  state: AdminState;
  update: (fn: (previous: AdminState) => AdminState, notice?: string) => boolean;
  notify: (message: string) => void;
  notice: string;
  shared: boolean;
  leadStore: ReturnType<typeof useAdminLeads>;
  workspace: Workspace | null;
  pending: boolean;
  dirty: boolean;
  recovery: 'session' | 'conflict' | null;
  reloadLatest: () => Promise<void>;
  copyDraft: () => void;
  submit: (action: WorkspaceMutation['action']) => Promise<boolean>;
};

const Context = createContext<Store | null>(null);

export function AdminStore({ children, shared = false }: { children: ReactNode; shared?: boolean }) {
  const [state, setState] = useState(adminSeed);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const leadStore = useAdminLeads(shared, setNotice);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [pending, setPending] = useState(false);
  const [recovery, setRecovery] = useState<Store['recovery']>(null);
  const busy = useRef(false);
  const dirty = !!workspace && JSON.stringify(sharedContent(state)) !== JSON.stringify(sharedContent(workspace.draft));

  useEffect(() => {
    if (shared) {
      const controller = new AbortController();
      async function load() {
        try {
          const response = await fetch('/api/admin/workspace', { cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error);
          setWorkspace(data);
          setState({ ...adminSeed, ...data.draft, publishedSections: data.published?.sections ?? [], publishedAt: data.published_at ?? '' });
          setReady(true);
        } catch (error) {
          if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : 'Unable to load workspace.');
        }
      }
      void load();
      return () => controller.abort();
    }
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
  }, [shared]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!dirty && !pending) return;
    function beforeUnload(event: BeforeUnloadEvent) { event.preventDefault(); }
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty, pending]);

  function update(fn: (previous: AdminState) => AdminState, message?: string) {
    try {
      if (shared && busy.current) return false;
      const next = fn(shared ? state : adminStorage.read());
      if (!shared) adminStorage.write(next);
      setState(next);
      if (message) setNotice(shared ? 'Draft updated. Save the draft to share your changes.' : message);
      return true;
    } catch {
      setNotice(shared ? 'Unable to update the draft.' : 'Unable to save. Browser storage may be full or unavailable.');
      return false;
    }
  }

  async function submit(action: WorkspaceMutation['action']) {
    if (!workspace || busy.current || recovery === 'conflict' || (action !== 'save' && (dirty || workspace.role !== 'publisher'))) return false;
    const payload = adminContent.safeParse(sharedContent(state));
    if (action === 'save' && !payload.success) {
      setNotice('Check draft fields and use HTTPS or site-relative media URLs.');
      return false;
    }
    busy.current = true;
    setPending(true);
    try {
      const response = await fetch('/api/admin/workspace', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'save' ? { action, revision: workspace.revision, content: payload.data } : { action, revision: workspace.revision }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await response.json();
      if (response.status === 401) {
        setRecovery('session');
        return false;
      }
      if (response.status === 409 && data.code === 'revision_conflict') {
        setRecovery('conflict');
        return false;
      }
      if (!response.ok) throw new Error(data.error);
      setRecovery(null);
      setWorkspace(data);
      setState({ ...adminSeed, ...data.draft, publishedSections: data.published?.sections ?? [], publishedAt: data.published_at ?? '' });
      setNotice(action === 'save' ? 'Shared draft saved.' : action === 'publish' ? 'Website content published.' : 'Previous publication restored.');
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save the shared workspace.');
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function reloadLatest() {
    if (busy.current) return;
    if (dirty && !window.confirm('Discard your unsaved changes and load the latest workspace?')) return;
    busy.current = true;
    setPending(true);
    try {
      const response = await fetch('/api/admin/workspace', { cache: 'no-store', signal: AbortSignal.timeout(15000) });
      const data = await response.json();
      if (response.status === 401) {
        setRecovery('session');
        return;
      }
      if (!response.ok) throw new Error(data.error);
      setWorkspace(data);
      setState({ ...adminSeed, ...data.draft, publishedSections: data.published?.sections ?? [], publishedAt: data.published_at ?? '' });
      setRecovery(null);
      setNotice('Latest workspace loaded.');
    } catch {
      setNotice('Unable to reload the workspace. Your draft is still open.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  function copyDraft() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(sharedContent(state), null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'seguevisit-workspace-draft.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('Draft copy downloaded. Your changes are still open.');
  }

  return <Context.Provider value={{ state, update, notify: setNotice, notice, shared, leadStore, workspace, pending, dirty, recovery, reloadLatest, copyDraft, submit }}>
    {ready ? children : loadError ? <main className="p-8"><p role="alert">{loadError}</p><button type="button" onClick={() => location.reload()}>Reload workspace</button></main> : <p className="p-8" role="status">Loading workspace…</p>}
    {notice && <div role="status" className="admin-toast">{notice}</div>}
  </Context.Provider>;
}

export function useAdmin() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing admin store');
  return value;
}
