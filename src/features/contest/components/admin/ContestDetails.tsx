'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Contest, ContestConfig } from '../../contexts/contest/contestTypes';
import { useContestStore } from '../../contexts/contest/ContestContext';
import { useContestSubscription, useMatchupsSubscription } from '../../lib/realtime';
import Link from 'next/link';
import { contestApi } from '../../lib/api/contestApi';
import { getRoundLabel } from '../../lib/domain/contestGetters';
import { getEffectiveConfig } from '../../lib/domain/validation';
import { AdminContestants } from './AdminContestants';
import { AdminContestRounds } from './AdminContestRounds';
import { ContestConfigEditor } from './ContestConfigEditor';
import { useContestScores } from './useContestScores';
import { useSelectedRound } from './useSelectedRound';
import { AdminJudgingControls } from './AdminJudgingControls';
import { useJudgingTableRecovery } from '../../lib/realtime/useJudgingTableRecovery';

interface ContestDetailsProps {
  contest: Contest;
  onContestUpdated: (contest: Contest) => void;
}

export function ContestDetails({ contest, onContestUpdated }: ContestDetailsProps) {
  const router = useRouter();
  const { deleteContest, matchupsByContestId } = useContestStore();
  useContestSubscription(contest.id);
  useMatchupsSubscription(contest.id);
  const matchups = matchupsByContestId[contest.id] ?? [];
  useJudgingTableRecovery(contest, matchups, true);

  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const rounds = contest.rounds ?? [];
  const { activeRoundId, selectedRoundId, setSelectedRoundId } = useSelectedRound(rounds, matchups);
  const contestScores = useContestScores(contest.id, matchups);

  const activeRoundLabel = getRoundLabel(contest, activeRoundId);
  const config = getEffectiveConfig(contest);
  const simultaneous = contest.scoringMode === 'simultaneous';
  const hasScores = matchups.some((m) => m.entries.some((e) => (e.voteCount ?? 0) > 0));

  const handleSaveConfig = async (nextConfig: ContestConfig) => {
    const result = await contestApi.updateContestConfig(contest.id, nextConfig);
    if (!result.success || !result.data) {
      throw new Error(result.error ?? 'Failed to update config');
    }
    onContestUpdated(result.data);
  };

  const handleDeleteContest = async () => {
    const confirmed = window.confirm(
      `Delete "${contest.name}" and remove access to its entries and scores? This action cannot be undone.`,
    );
    if (!confirmed) return;

    setIsDeleting(true);
    setDeleteError(null);

    const success = await deleteContest(contest.id);
    if (success) {
      router.push('/admin');
      return;
    }

    setDeleteError('Failed to delete contest');
    setIsDeleting(false);
  };

  return (
    <div className="admin-contest-details" data-mixology={config.theme === 'mixology' || undefined} data-bakery={config.theme === 'gingerbread' || undefined}>
      <header className="admin-contest-details__header">
        <div>
          <h2>{contest.name}</h2>
          <Link href={`/contest/${contest.id}`}>{config.theme === 'gingerbread' ? 'Open birthday party' : 'Open contest'}</Link>
          <p className="admin-detail-meta">
            {contest.location ?? 'No location'} · {simultaneous ? 'Simultaneous judging' : activeRoundLabel}
          </p>
        </div>
        <button
          type="button"
          className="button-secondary button-secondary--danger"
          onClick={handleDeleteContest}
          disabled={isDeleting}
        >
          {isDeleting ? 'Deleting...' : 'Delete Contest'}
        </button>
      </header>

      {deleteError ? (
        <div className="admin-phase-controls__message--error" style={{ marginBottom: '1rem' }}>
          {deleteError}
        </div>
      ) : null}

      <AdminJudgingControls contest={contest} matchups={matchups} onUpdate={onContestUpdated} />
      {!hasScores && (!simultaneous || (contest.judgingPhase ?? 'setup') === 'setup') && (
        <details className="admin-config-disclosure">
          <summary className="admin-config-disclosure__summary">Scoring setup</summary>
          <ContestConfigEditor contest={contest} onSave={handleSaveConfig} />
        </details>
      )}
      {!simultaneous && <AdminContestRounds
        contest={contest}
        config={config}
        matchups={matchups}
        selectedRoundId={selectedRoundId}
        onSelectRound={setSelectedRoundId}
      />}
      <AdminContestants contest={contest} matchups={matchups} contestScores={contestScores} />
    </div>
  );
}
