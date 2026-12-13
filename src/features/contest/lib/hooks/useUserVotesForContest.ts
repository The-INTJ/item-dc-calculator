'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { contestApi } from '../api/contestApi';
import type { ScoreEntry } from '../../contexts/contest/contestTypes';

/**
 * Loads the score entries the current user has submitted for a contest and
 * exposes the set of matchup ids they've voted on. VoteModal calls
 * `refresh` after a successful submit so the navigator can swap "Vote" →
 * "Change vote" and show a "Voted" indicator immediately.
 */
export function useUserVotesForContest(
  contestId: string | null,
  userId: string | null,
  teamId?: string,
) {
  const [saved, setSaved] = useState<{ contestId: string; userId: string; scores: ScoreEntry[] } | null>(null);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  const record = useCallback((entries: ScoreEntry[]) => {
    setSaved((previous) => {
      if (!previous || previous.contestId !== contestId || previous.userId !== userId) return previous;
      const byId = new Map(previous.scores.map((score) => [score.id, score]));
      entries.forEach((entry) => byId.set(entry.id, entry));
      return { ...previous, scores: Array.from(byId.values()) };
    });
    refresh();
  }, [contestId, userId, refresh]);

  useEffect(() => {
    if (!contestId || !userId) return;

    let cancelled = false;
    setError(false);

    contestApi
      .getScoresForUser(contestId, userId)
      .then((result) => {
        if (cancelled) return;
        if (!result.success || !result.data) {
          setError(true);
          return;
        }
        setSaved({ contestId, userId, scores: result.data });
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [contestId, userId, tick, teamId]);

  const scores = saved && saved.contestId === contestId && saved.userId === userId ? saved.scores : undefined;
  const votedMatchupIds = useMemo(() => new Set(scores?.map((score) => score.matchupId)), [scores]);
  return { scores, votedMatchupIds, refresh, record, error };
}
