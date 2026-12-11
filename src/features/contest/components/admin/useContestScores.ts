'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Entry, Matchup, ScoreEntry } from '../../contexts/contest/contestTypes';
import { contestApi } from '../../lib/api/contestApi';

const NO_SCORES: ScoreEntry[] = [];
interface EntryScores {
  count: Entry['voteCount'];
  sum: Entry['sumScore'];
  scores: ScoreEntry[];
}

/** Participant history only changes when votes do. Reuse completed reads across live bracket updates. */
export function useContestScores(contestId: string, matchups: Matchup[]): ScoreEntry[] {
  const history = useMemo(() => ({ contestId, cache: new Map<string, EntryScores>() }), [contestId]);
  const [contestScores, setContestScores] = useState(NO_SCORES);

  useEffect(() => {
    if (!history.contestId) return;
    const { cache } = history;

    let current = true;
    const entries = matchups.flatMap((matchup) => matchup.entries);
    async function readEntry(entry: Entry) {
      const previous = cache.get(entry.id);
      if (entry.voteCount === 0) {
        cache.delete(entry.id);
        return NO_SCORES;
      }
      if (previous && entry.voteCount !== undefined && previous.count === entry.voteCount && previous.sum === entry.sumScore) {
        return previous.scores;
      }
      const result = await contestApi.getScoresForEntry(history.contestId, entry.id);
      if (!result.success) return previous?.scores ?? NO_SCORES;
      const scores = result.data ?? NO_SCORES;
      if (current) cache.set(entry.id, { count: entry.voteCount, sum: entry.sumScore, scores });
      return scores;
    }

    void Promise.all(entries.map(readEntry)).then((groups) => {
      if (current) setContestScores(groups.length ? groups.flat() : NO_SCORES);
    });
    return () => { current = false; };
  }, [history, matchups]);

  return contestScores;
}
