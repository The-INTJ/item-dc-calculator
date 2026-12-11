'use client';

import { useContestStore } from '@/contest/contexts/contest/ContestContext';
import { useContestSubscription, useMatchupsSubscription } from '../realtime';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';

export type ResolvedContestStatus = 'loading' | 'ready' | 'missing';

const EMPTY_MATCHUPS: Matchup[] = [];

export function useResolvedContest(contestId: string | null, initialContest?: Contest) {
  const { contests, matchupsByContestId, loading } = useContestStore();

  const contest = contestId
    ? contests.find((item) => item.id === contestId || item.slug === contestId) ?? initialContest ?? null
    : null;

  useContestSubscription(contest?.id ?? null);
  useMatchupsSubscription(contest?.id ?? null);

  const matchups: Matchup[] = contest ? matchupsByContestId[contest.id] ?? EMPTY_MATCHUPS : EMPTY_MATCHUPS;

  const status: ResolvedContestStatus = contest ? 'ready' : loading ? 'loading' : 'missing';

  return { contest, matchups, status };
}
