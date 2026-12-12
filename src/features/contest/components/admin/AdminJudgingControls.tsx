'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Contest } from '../../contexts/contest/contestTypes';
import { contestApi } from '../../lib/api/contestApi';
import { canChooseScoringMode, judgingLabels } from '../../lib/domain/simultaneousJudging';
import { getEntryLabelPlural } from '../../lib/domain/contestLabels';
import { ScoringModeField } from './ScoringModeField';

export function AdminJudgingControls({ contest, onUpdate }: { contest: Contest; onUpdate: (value: Contest) => void }) {
  const [pending, setPending] = useState<Partial<Contest> | null>(null);
  const busy = pending !== null;
  const [error, setError] = useState('');
  const phase = contest.judgingPhase ?? 'setup';
  const simultaneous = contest.scoringMode === 'simultaneous';
  const canChoose = canChooseScoringMode(contest);
  const plural = getEntryLabelPlural(contest.config).toLowerCase();
  const bakery = contest.config?.theme === 'gingerbread';

  async function save(updates: Partial<Contest>) {
    setPending(updates);
    setError('');
    const result = await contestApi.updateContest(contest.id, updates);
    if (result.data && result.success) onUpdate(result.data);
    else setError(result.error ?? 'Could not save judging settings.');
    setPending(null);
  }
  if (!simultaneous && !canChoose) return null;
  return (
    <section className="admin-details-section table-admin">
      {canChoose && <ScoringModeField value={pending?.scoringMode ?? contest.scoringMode ?? 'bracketed'} disabled={busy}
        onChange={(scoringMode) => void save({ scoringMode })} />}
      {simultaneous && <>
        <header><h3>Judging table</h3><strong>{judgingLabels[phase]}</strong></header>
        <p>{phase === 'setup' ? `Add the ${plural} below or invite guests to enter their own. Open judging when the table is ready.`
          : phase === 'open' ? 'Guests can score in any order. Close judging to reveal the results.'
          : 'Results are on the display. Reopen judging to accept more scores.'}</p>
        {bakery && <p>The display reveals one winner per category, then counts down the overall top three.</p>}
        <div className="table-admin__actions">
          <button type="button" className="button-primary" disabled={busy || !contest.contestants.length}
            onClick={() => void save({ judgingPhase: phase === 'open' ? 'closed' : 'open' })}>
            {phase === 'open' ? 'Close judging and reveal results' : phase === 'closed' ? 'Reopen judging' : 'Open judging'}
          </button>
          <Link href={`/contest/${contest.id}/display`}>Display mode</Link>
        </div>
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
