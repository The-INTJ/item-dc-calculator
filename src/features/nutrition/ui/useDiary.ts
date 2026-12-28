import { useEffect, useRef, useState } from 'react';
import { fetchJson } from '@/contest/lib/api/fetchWithAuth';
import { eastern } from '../calendar';
import type { Change, Mutation, Snapshot } from '../types';

const endpoint = '/api/nutrition';
type Mode = 'card' | 'recent' | 'all';
type Revision = Pick<Snapshot, 'today' | 'time' | 'version'>;

async function load(mode: Mode, last?: Snapshot): Promise<Snapshot> {
  const opts = { cache: 'no-store' } as const;
  if (last) {
    const revision = await fetchJson<Revision>(endpoint + '?revision=1', opts);
    if (last.version === revision.version && last.today === revision.today) return { ...last, ...revision };
  }
  const query = mode === 'card' ? '?from=' + eastern().today : mode === 'all' ? '?from=1900-01-01' : '';
  const result = await fetchJson<Snapshot>(endpoint + query, opts);
  while (result.nextFrom) {
    const page = await fetchJson<Snapshot>(endpoint + '?from=' + result.nextFrom, opts);
    if (result.version !== page.version || page.today !== result.today) throw new Error('Diary changed. Refresh to continue.');
    result.days.push(...page.days);
    result.nextFrom = page.nextFrom;
  }
  return result;
}

export function useDiary(mode: Mode) {
  const [data, setData] = useState<Snapshot>();
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);
  const pending = useRef<Mutation | null>(null);

  useEffect(() => {
    let disposed = false;
    let last: Snapshot | undefined;
    async function read() {
      if (document.hidden) return;
      const id = ++sequence.current;
      try {
        const result = await load(mode, last);
        if (!disposed && id === sequence.current) {
          last = result;
          setData(result);
          setError('');
        }
      } catch (e) {
        if (!disposed && id === sequence.current) {
          const message = e instanceof Error ? e.message : 'Could not load the diary.';
          if (message === 'Owner sign-in required.') {
            last = undefined;
            setData(undefined);
          }
          setError(message);
        }
      }
    }
    void read();
    const timer = window.setInterval(read, 60000);
    document.addEventListener('visibilitychange', read);
    window.addEventListener('focus', read);
    return () => {
      disposed = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', read);
      window.removeEventListener('focus', read);
    };
  }, [mode, refresh]);

  function reload() { setRefresh(n => n + 1); }

  async function save(change: Change, version: number) {
    if (busy) return;
    setBusy(true);
    const changes = [change];
    const last = pending.current;
    if (!last || last.version !== version || JSON.stringify(last.changes) !== JSON.stringify(changes)) {
      pending.current = { requestId: crypto.randomUUID(), changes, version };
    }
    try {
      await fetchJson(endpoint, { method: 'POST', body: JSON.stringify(pending.current) });
      pending.current = null;
      sequence.current++;
      reload();
    } catch (error) {
      reload();
      throw error;
    } finally {
      setBusy(false);
    }
  }
  return { data, busy, error, save, reload };
}
