'use client';

import { useAuth } from '@/contest/contexts/auth/AuthContext';
import { useResolvedContest } from '@/contest/lib/hooks/useResolvedContest';
import { ContestDisplay } from '@/contest/components/ui/ContestDisplay';
import { PartyGuestForm } from '@/contest/components/gingerbread/PartyGuestForm';
import type { Contest } from '@/contest/contexts/contest/contestTypes';

export function LiveDisplay({ initialContest }: { initialContest: Contest }) {
  const { session, loading: authLoading } = useAuth();
  const { contest, matchups, status } = useResolvedContest(initialContest.id, session ? initialContest : undefined);

  if (initialContest.config?.theme === 'gingerbread' && !session && !authLoading) {
    return <div className="bakery-display-join" data-bakery><h1>{initialContest.name}</h1><PartyGuestForm display /></div>;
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
