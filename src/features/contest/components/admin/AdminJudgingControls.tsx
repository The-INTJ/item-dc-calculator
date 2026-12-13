'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { contestApi } from '../../lib/api/contestApi';
import { canChooseScoringMode, judgingLabels } from '../../lib/domain/simultaneousJudging';
import { getEntryLabelPlural } from '../../lib/domain/contestLabels';
import { usesBuildTeams } from '../../lib/domain/buildTeams';
import { ScoringModeField } from './ScoringModeField';
import { AdminAwardControls } from './AdminAwardControls';

interface Props {
  contest: Contest;
  matchups: Matchup[];
  onUpdate: (value: Contest) => void;
}

export function AdminJudgingControls({ contest, matchups, onUpdate }: Props) {
  const [pending, setPending] = useState<Partial<Contest> | null>(null);
  const busy = pending !== null;
  const [error, setError] = useState('');
  const phase = contest.judgingPhase ?? 'setup';
  const simultaneous = contest.scoringMode === 'simultaneous';
  const canChoose = canChooseScoringMode(contest);
  const plural = getEntryLabelPlural(contest.config).toLowerCase();
  const party = !!contest.config?.theme;
  const bakery = contest.config?.theme === 'gingerbread';

  async function save(updates: Partial<Contest>) {
    setPending(updates);
    setError('');
    const result = await contestApi.updateContest(contest.id, updates);
    if (result.data && result.success) onUpdate(result.data);
    else setError(result.error ?? 'Could not save judging settings.');
    setPending(null);
  }
  if (!simultaneous && !canChoose && !party) return null;
  const prompted = party && contest.promptedAdvance;
  return (
    <section className="admin-details-section table-admin">
      {canChoose && <ScoringModeField value={pending?.scoringMode ?? contest.scoringMode ?? 'bracketed'} disabled={busy}
        onChange={(scoringMode) => void save({ scoringMode })} />}
      {simultaneous && <>
        <header><h3>Judging table</h3><strong>{judgingLabels[phase]}</strong></header>
        {bakery ? <p>{phase === 'closed'
          ? 'Reopen judging to accept more sugar ballots and restart the awards.'
          : 'Even builds with wet icing can be scored. The TV sorts builds by sugar ballots received and keeps scores secret.'}</p>
        : <p>{phase === 'setup' ? `Add the ${plural} below or invite guests to enter their own. Open judging when the table is ready.`
          : phase === 'open' ? 'Guests can score in any order. Close judging to reveal the results.'
          : 'Results are on the display. Reopen judging to accept more scores.'}</p>}
        {usesBuildTeams(contest) && phase !== 'closed' && <p>
          Only outside judges score a build. Check teams under Participants before closing.
          Skipped ballots have no effect on averages.
        </p>}
        <div className="table-admin__actions">
          <button type="button" className="button-primary" disabled={busy || !contest.contestants.length}
            onClick={() => void save({ judgingPhase: phase === 'open' ? 'closed' : 'open' })}>
            {phase === 'open'
              ? prompted ? 'Close judging and start awards' : 'Close judging and reveal results'
              : phase === 'closed' ? 'Reopen judging' : 'Open judging'}
          </button>
          <Link href={`/contest/${contest.id}/display`}>Display mode</Link>
        </div>
      </>}
      {party && <AdminAwardControls contest={contest} matchups={matchups} busy={busy} save={save} />}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
