import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchJson } from '@/contest/lib/api/fetchWithAuth';
import type { Board, Todo } from '../types';

export const base = '/api/todo/items';
export const taskHeaders = (task: Todo) => ({ 'If-Match': '"' + task.version + '"' });
export type Action = (write: () => Promise<unknown>) => Promise<boolean>;
const message = (error: unknown) => error instanceof Error ? error.message : 'Request failed.';

export function useBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const reading = useRef<AbortController | null>(null);
  const writing = useRef(false);
  const refresh = useCallback(async () => {
    if (reading.current) return;
    const read = new AbortController();
    reading.current = read;
    const timeout = window.setTimeout(() => {
      if (reading.current !== read) return;
      reading.current = null;
      read.abort();
      setError('The list is taking too long to load. Check your connection and refresh.');
    }, 45_000);
    try {
      const fresh = await fetchJson<Board>(base, { cache: 'no-store', signal: read.signal });
      if (reading.current === read) { setBoard(fresh); setError(''); }
    } catch (err) {
      if (reading.current === read) setError(message(err));
    } finally {
      window.clearTimeout(timeout);
      if (reading.current === read) reading.current = null;
    }
  }, []);
  useEffect(() => {
    void refresh();
    const visibleRefresh = () => { if (!document.hidden && !writing.current) void refresh(); };
    const timer = window.setInterval(visibleRefresh, 30_000);
    window.addEventListener('focus', visibleRefresh);
    window.addEventListener('online', visibleRefresh);
    document.addEventListener('visibilitychange', visibleRefresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', visibleRefresh);
      document.removeEventListener('visibilitychange', visibleRefresh);
      window.removeEventListener('online', visibleRefresh);
      reading.current?.abort();
      reading.current = null;
    };
  }, [refresh]);
  const act: Action = async work => {
    if (writing.current) return false;
    writing.current = true;
    reading.current?.abort();
    reading.current = null;
    setBusy(true);
    try {
      await work();
      await refresh();
      return true;
    } catch (err) {
      await refresh();
      setError(message(err));
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };
  return { board, error, busy, refresh: () => { if (!writing.current) void refresh(); }, act };
}
