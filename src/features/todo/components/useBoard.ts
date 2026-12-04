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
  const requestNumber = useRef(0);
  const writing = useRef(false);
  const refresh = useCallback(async () => {
    const number = ++requestNumber.current;
    try {
      const fresh = await fetchJson<Board>(base, { cache: 'no-store' });
      if (number === requestNumber.current) { setBoard(fresh); setError(''); }
    } catch (err) {
      if (number === requestNumber.current) setError(message(err));
    }
  }, []);
  useEffect(() => {
    void refresh();
    const visibleRefresh = () => { if (!document.hidden && !writing.current) void refresh(); };
    const timer = window.setInterval(visibleRefresh, 30_000);
    window.addEventListener('focus', visibleRefresh);
    document.addEventListener('visibilitychange', visibleRefresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', visibleRefresh);
      document.removeEventListener('visibilitychange', visibleRefresh);
      requestNumber.current++;
    };
  }, [refresh]);
  const act: Action = async work => {
    if (writing.current) return false;
    writing.current = true;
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
  return { board, error, busy, refresh, act };
}
