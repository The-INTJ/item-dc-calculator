'use client';

import { useMemo } from 'react';
import { ConfirmDialog } from '@/components/ui';
import type { Contest, Matchup, ScoreEntry } from '../../contexts/contest/contestTypes';
import { AddContestantForm } from './AddContestantForm';
import { ContestantCard } from './ContestantCard';
import {
  buildEntriesByContestantId,
  buildParticipants,
  type ParticipantDetails,
} from './participantDetails';
import { useContestantActions } from './useContestantActions';
import { getEntryLabel } from '../../lib/domain/contestLabels';
import { usesBuildTeams } from '../../lib/domain/buildTeams';
import { TeamPicker } from '../gingerbread/TeamPicker';

interface AdminContestantsProps {
  contest: Contest;
  matchups: Matchup[];
  contestScores: ScoreEntry[];
}

export function AdminContestants({ contest, matchups, contestScores }: AdminContestantsProps) {
  const {
    expandedIds,
    actionError,
    pendingRemoval,
    setPendingRemoval,
    toggleExpanded,
    handleSetEntryName,
    handleAddContestant,
    confirmRemoval,
  } = useContestantActions(contest);

  const rounds = contest.rounds ?? [];
  const contestants = contest.contestants ?? [];
  const voters = contest.voters ?? [];
  const simultaneous = contest.scoringMode === 'simultaneous';
  const teams = usesBuildTeams(contest);
  const setup = (contest.judgingPhase ?? 'setup') === 'setup';
  const firstRoundSeeded = rounds.length > 0 && matchups.some((m) => m.roundId === rounds[0].id);

  const entriesByContestantId = useMemo(
    () => buildEntriesByContestantId(matchups, rounds),
    [matchups, rounds],
  );

  const participants = useMemo<ParticipantDetails[]>(
    () =>
      buildParticipants(contestants, voters, entriesByContestantId, rounds, matchups, contestScores, simultaneous, teams),
    [contestants, voters, entriesByContestantId, rounds, matchups, contestScores, simultaneous, teams],
  );

  return (
    <section className="admin-details-section">
      <header className="admin-participants-header">
        <h3>Participants ({participants.length})</h3>
      </header>

      {actionError && (
        <p className="admin-phase-controls__message--error">{actionError}</p>
      )}

      {participants.length === 0 ? (
        <p className="admin-empty">No participants yet.</p>
      ) : (
        <ul className="admin-participants-list">
          {participants.map((participant) => (
            <ContestantCard
              key={participant.id}
              participant={participant}
              teamControl={teams && !participant.contestantId &&
                <TeamPicker host contest={contest} cards={matchups} userId={participant.id} displayName={participant.displayName} />}
              bakery={contest.config?.theme === 'gingerbread'}
              tableEntryLabel={simultaneous ? getEntryLabel(contest.config) : undefined}
              readOnly={simultaneous && contest.judgingPhase === 'closed'}
              rounds={rounds}
              expanded={expandedIds.has(participant.id)}
              onToggle={() => toggleExpanded(participant.id)}
              onSetEntryName={handleSetEntryName}
              onRemoveContestant={
                participant.contestantId && (!simultaneous || setup) ? () => setPendingRemoval(participant) : null
              }
            />
          ))}
        </ul>
      )}

      {(!simultaneous || contest.judgingPhase !== 'closed') &&
        <AddContestantForm firstRoundSeeded={firstRoundSeeded} onSubmit={handleAddContestant} />}

      <ConfirmDialog
        open={pendingRemoval !== null}
        title="Remove contestant?"
        message={
          pendingRemoval && simultaneous ? `Remove ${pendingRemoval.displayName} and their ${getEntryLabel(contest.config).toLowerCase()} from the judging table?` : pendingRemoval
            ? `Removes ${pendingRemoval.displayName}'s ${pendingRemoval.entries.length === 1 ? 'entry' : 'entries'} from ${pendingRemoval.entries.length} matchup${pendingRemoval.entries.length === 1 ? '' : 's'} and recalculates winners (an abandoned opponent auto-advances as a bye). Votes they cast on other entries are kept. This cannot be undone.`
            : ''
        }
        confirmLabel="Yes, remove"
        cancelLabel="Keep contestant"
        onConfirm={confirmRemoval}
        onCancel={() => setPendingRemoval(null)}
      />
    </section>
  );
}
