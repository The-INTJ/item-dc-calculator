'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contest/contexts/auth/AuthContext';
import { setRecentContest } from '@/contest/lib/hooks/useRecentContest';
import { markContestVisited } from '@/contest/lib/hooks/useVisitedContests';
import { useUserVotesForContest } from '@/contest/lib/hooks/useUserVotesForContest';
import { useViewedRound } from '@/contest/lib/hooks/useViewedRound';
import { useMyMatchupEntries } from '@/contest/lib/hooks/useMyMatchupEntries';
import { ContestRoundNavigator } from '@/contest/components/ui/ContestRoundNavigator';
import { JudgingTable } from '@/contest/components/simultaneous/JudgingTable';
import { ContestantCta } from '@/contest/components/ui/ContestantCta';
import { VoteModal } from '@/contest/components/ui/VoteModal';
import { ContestDetailHeader } from '@/contest/components/contestPage/ContestDetailHeader';
import { MyMatchupEntriesSection } from '@/contest/components/contestPage/MyMatchupEntriesSection';
import { ContestantRoster } from '@/contest/components/contestPage/ContestantRoster';
import { GingerbreadJudgingCard } from '@/contest/components/gingerbread/GingerbreadJudgingCard';
import { GingerbreadAwards } from '@/contest/components/gingerbread/GingerbreadAwards';
import { gingerbreadFinal } from '@/contest/lib/presentation/gingerbreadAwards';
import { PartyGuestForm } from '@/contest/components/gingerbread/PartyGuestForm';
import { TeamPicker } from '@/contest/components/gingerbread/TeamPicker';
import { teamFor } from '@/contest/lib/domain/buildTeams';
import { useResolvedContest } from '@/contest/lib/hooks/useResolvedContest';
import { useJudgingTableRecovery } from '@/contest/lib/realtime/useJudgingTableRecovery';
import { getContestantLabel, getEntryLabel } from '@/contest/lib/domain/contestLabels';
import { getUserContestRole } from '@/contest/lib/domain/userContestState';
import type { Contest } from '@/contest/contexts/contest/contestTypes';

interface ContestPageClientProps {
  contestId: string;
  initialContest: Contest;
}

export default function ContestPageClient({ contestId, initialContest }: ContestPageClientProps) {
  const { session, loading: authLoading } = useAuth();
  const { contest: liveContest, matchups } = useResolvedContest(contestId, initialContest);
  const contest = liveContest ?? initialContest;

  const { rounds, activeRoundId, viewedRoundId, viewRound } = useViewedRound(contest, matchups);
  const [selectedMatchupId, setSelectedMatchupId] = useState<string | null>(null);
  const closeBallot = useCallback(() => setSelectedMatchupId(null), []);
  const simultaneous = contest.scoringMode === 'simultaneous';
  const birthday = contest.config?.theme === 'gingerbread';
  const final = gingerbreadFinal(contest, matchups);

  useEffect(() => {
    setRecentContest({ id: contest.id, name: contest.name });
    markContestVisited(contest.id);
  }, [contest.id, contest.name]);

  const userId = session?.firebaseUid ?? session?.sessionId ?? null;
  useJudgingTableRecovery(contest, matchups, Boolean(userId));
  const contestRole = getUserContestRole(userId, contest);
  const teamId = teamFor(contest, userId)?.id;
  const ballots = useUserVotesForContest(contest.id, userId, teamId);
  const contestantLabel = getContestantLabel(contest.config);
  const entryLabel = getEntryLabel(contest.config);
  const showContestantButton = userId && !teamId && !final && contestRole !== 'contestant' && (!simultaneous || contest.judgingPhase !== 'closed');

  const mine = useMyMatchupEntries(contest, matchups, userId);
  const editor = <MyMatchupEntriesSection contest={contest} entryLabel={entryLabel} {...mine} />;

  const selectedMatchup = matchups.find(matchup => matchup.id === selectedMatchupId);
  const ownBallot = Boolean(teamId && selectedMatchup?.entries[0]?.contestantId === teamId);
  useEffect(() => {
    // A host can assign a team while the judge has that build open on another device.
    if (ownBallot) closeBallot();
  }, [ownBallot, closeBallot]);

  return (
    <div className="contest-detail-page" data-bakery={contest.config?.theme === 'gingerbread' || undefined}>
      <ContestDetailHeader contest={contest} contestId={contestId} />
      {(birthday || simultaneous) && !session && !authLoading && <PartyGuestForm birthday={birthday} results={Boolean(final) || contest.judgingPhase === 'closed'} />}

      {final && userId && <GingerbreadAwards key={contest.id} contest={contest} final={final} />}
      {birthday && !final && editor}
      {userId && !final && <TeamPicker contest={contest} cards={matchups} userId={userId}
        displayName={session?.profile.displayName ?? 'Guest'} />}
      {!final && simultaneous && userId && <JudgingTable contest={contest} cards={matchups} teamId={teamId}
        ballots={ballots} onScore={setSelectedMatchupId} />}
      {!final && !simultaneous && (!birthday || userId) && <ContestRoundNavigator
        rounds={rounds}
        activeRoundId={activeRoundId}
        viewedRoundId={viewedRoundId}
        votedMatchupIds={ballots.votedMatchupIds}
        participationKnown={Boolean(userId)}
        onViewRound={viewRound}
        onVoteMatchup={setSelectedMatchupId}
      />}

      {showContestantButton && userId && (
        <ContestantCta
          contestId={contest.id}
          userDisplayName={session?.profile.displayName ?? 'Guest'}
          contestantLabel={contestantLabel}
          entryLabel={entryLabel}
          simultaneous={simultaneous}
        />
      )}

      {contestRole === 'contestant' && (
        <section className="contest-actions">
          <p className="contest-role-badge">You are a {contestantLabel}</p>
        </section>
      )}

      {!birthday && editor}

      {!final && <ContestantRoster contest={contest} contestantLabel={contestantLabel} />}
      {contest.config?.theme === 'gingerbread' && <GingerbreadJudgingCard config={contest.config} />}

      {selectedMatchup && !ownBallot && (
        <VoteModal
          key={selectedMatchup.id}
          open
          onClose={closeBallot}
          onSubmitted={ballots.record}
          savedScores={simultaneous ? ballots.scores : undefined}
          contest={contest}
          matchup={selectedMatchup}
        />
      )}
    </div>
  );
}
