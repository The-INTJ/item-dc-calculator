'use client';

import { useAuth } from '@/contest/contexts/auth/AuthContext';
import { useResolvedContest } from '@/contest/lib/hooks/useResolvedContest';
import { useJudgingTableRecovery } from '@/contest/lib/realtime/useJudgingTableRecovery';
import { ContestDisplay } from '@/contest/components/ui/ContestDisplay';
import { PartyGuestForm } from '@/contest/components/party/PartyGuestForm';
import type { Contest } from '@/contest/contexts/contest/contestTypes';

export function LiveDisplay({ initialContest }: { initialContest: Contest }) {
  const { session, loading: authLoading } = useAuth();
  const { contest, matchups, status } = useResolvedContest(initialContest.id, session ? initialContest : undefined);
  useJudgingTableRecovery(contest, matchups, Boolean(session));

  const birthday = initialContest.config?.theme === 'gingerbread';
  const mixology = initialContest.config?.theme === 'mixology';
  if ((birthday || mixology || initialContest.scoringMode === 'simultaneous') && !session && !authLoading) {
    return <div className="bakery-display-join" data-bakery={birthday || undefined} data-mixology={mixology || undefined}><h1>{initialContest.name}</h1><PartyGuestForm display mixology={mixology} birthday={birthday} /></div>;
  }
  if (status === 'ready' && contest) return <ContestDisplay contest={contest} matchups={matchups} />;
  return (
    <div className="contest-display-page contest-display-page__state">
      <div className="contest-display-page__card" role="status">
        {status === 'loading' || authLoading ? 'Loading display...' : 'Contest not found.'}
      </div>
    </div>
  );
}
