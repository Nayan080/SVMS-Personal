'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lead } from '@/types/admin';
import type { LeadCreate, LeadPatch } from '@/lib/admin/lead-input';

export function useAdminLeads(shared: boolean, notify: (message: string) => void) {
  const [data, setData] = useState<{ leads: Lead[]; summary: { new: number; total: number } }>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const activeRead = useRef<AbortController | null>(null);
  const writing = useRef(false);

  const reload = useCallback(async () => {
    if (!shared || writing.current) return;
    activeRead.current?.abort();
    const request = new AbortController();
    activeRead.current = request;
    setError('');
    try {
      const response = await fetch('/api/admin/leads', {
        cache: 'no-store', signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load leads.');
      if (!request.signal.aborted) setData(result);
    } catch (error) {
      if (request.signal.aborted) return;
      setError(error instanceof Error ? error.message : 'Unable to load leads.');
    }
  }, [shared]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => void reload());
    const refresh = () => void reload();
    window.addEventListener('focus', refresh);
    const interval = shared ? window.setInterval(refresh, 30000) : undefined;
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      activeRead.current?.abort();
    };
  }, [reload, shared]);

  async function save(input: LeadCreate | LeadPatch) {
    if (writing.current) return false;
    writing.current = true;
    activeRead.current?.abort();
    setPending(true);
    let saved = false;
    try {
      const response = await fetch('/api/admin/leads', {
        method: 'id' in input ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input), signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save the lead.');
      notify('Lead saved.');
      saved = true;
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Unable to save the lead.');
    } finally {
      writing.current = false;
      setPending(false);
      void reload();
    }
    return saved;
  }

  return { data, error, pending, reload, save };
}
