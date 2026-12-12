'use client';

import { useEffect, useRef } from 'react';
import { useContestStore } from '../../contexts/contest/ContestContext';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { contestApi } from '../api/contestApi';

/** Catch up a quiet or interrupted live connection on the table, including when a phone wakes up. */
export function useJudgingTableRecovery(contest: Contest | null, cards: Matchup[], signedIn: boolean) {
  const { upsertContest, setMatchupsForContest } = useContestStore();
  const latest = useRef({ contest, cards, changedAt: Date.now() });
  const id = signedIn && contest?.scoringMode === 'simultaneous' ? contest.id : null;
  useEffect(() => {
    latest.current = { contest, cards, changedAt: Date.now() };
  }, [contest, cards]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    let pending = false;
    async function recover(force: boolean) {
      const before = latest.current;
      if (!id || pending || document.hidden || (!force && Date.now() - before.changedAt < 4500)) return;
      pending = true;
      const result = await contestApi.getJudgingTable(id);
      pending = false;
      if (!active || !result.success || !result.data) return;
      // Either listener may have delivered newer data during the HTTP read.
      if (before.contest === latest.current.contest) upsertContest(result.data.contest);
      if (before.cards === latest.current.cards) setMatchupsForContest(id, result.data.scorecards);
    }
    const wake = () => { void recover(true); };
    const interval = window.setInterval(() => { void recover(false); }, 5000);
    wake();
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [id, upsertContest, setMatchupsForContest]);
}
