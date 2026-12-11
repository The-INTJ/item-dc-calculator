'use client';

import { useEffect, useState } from 'react';
import type { Contest } from '../../contexts/contest/contestTypes';
import {
  setLastAdminContest,
  useLastAdminContest,
} from '../../lib/hooks/useLastAdminContest';

/**
 * Which contest the admin dashboard is showing. Opens on the one they were
 * last working in — admins live in a single contest for an evening — and
 * re-points at the freshest copy whenever the list refreshes underneath it.
 */
export function useSelectedAdminContest(contests: Contest[]) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const lastAdminContest = useLastAdminContest();
  const selectedContest = contests.find((c) => c.id === selectedId)
    ?? contests.find((c) => c.id === lastAdminContest?.id) ?? contests[0] ?? null;
  useEffect(() => {
    if (selectedContest && selectedContest.id !== selectedId) setSelectedId(selectedContest.id);
  }, [selectedContest, selectedId]);

  const selectContest = (contest: Contest) => {
    setSelectedId(contest.id);
    setLastAdminContest({ id: contest.id, name: contest.name });
  };

  return { selectedContest, selectContest };
}
