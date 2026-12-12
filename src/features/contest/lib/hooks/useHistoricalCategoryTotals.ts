'use client';

import { useEffect, useState } from 'react';
import type { Entry, ScoreBreakdown } from '../../contexts/contest/contestTypes';
import { contestApi } from '../api/contestApi';

type Totals = Map<string, ScoreBreakdown>;
const empty: Totals = new Map();

async function readTotals(contestId: string, entryId: string, count: number) {
  const result = await contestApi.getScoresForEntry(contestId, entryId);
  if (!result.success || result.data?.length !== count) throw new Error('Incomplete ballot history');
  const totals: ScoreBreakdown = {};
  for (const vote of result.data) {
    for (const [key, value] of Object.entries(vote.breakdown)) totals[key] = (totals[key] ?? 0) + value;
  }
  return [entryId, totals] as const;
}

/** Only entries with votes from before category totals shipped need a history read. */
export function useHistoricalCategoryTotals(contestId: string, entries: Entry[]) {
  const ids = entries.filter((entry) => entry.voteCount && !entry.categoryTotals);
  const key = ids.length ? JSON.stringify(ids.map((entry) => [entry.id, entry.voteCount])) : '';
  const [result, setResult] = useState<{ key: string; totals?: Totals }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!key) return;
    let current = true;
    const needed: [string, number][] = JSON.parse(key);
    Promise.all(needed.map(([id, count]) => readTotals(contestId, id, count)))
      .then((records) => { if (current) setResult({ key, totals: new Map(records) }); })
      .catch(() => { if (current) setResult({ key }); });
    return () => { current = false; };
  }, [contestId, key, attempt]);

  const retry = () => {
    setResult(undefined);
    setAttempt((value) => value + 1);
  };
  if (!key) return { totals: empty };
  if (key !== result?.key) return {};
  return { totals: result.totals, retry };
}
