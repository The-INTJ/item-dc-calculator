'use client';

import { useState } from 'react';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { contestApi } from '../../lib/api/contestApi';
import { teamFor, usesBuildTeams } from '../../lib/domain/buildTeams';
import { BakeryStamp } from './BakeryStamp';

interface Props {
  contest: Contest;
  cards: Matchup[];
  userId: string;
  displayName: string;
  host?: boolean;
}

export function TeamPicker({ contest, cards, userId, displayName, host }: Props) {
  const [choice, setChoice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!usesBuildTeams(contest) || !contest.contestants.length || contest.judgingPhase === 'closed') return null;
  const team = teamFor(contest, userId);
  if (team?.userId === userId) return null;
  if (team && !host) return (
    <aside className="baking-team" role="status">
      <strong>On {team.displayName}’s team</strong>
      <p>Only other teams and independent judges score your build. You can judge the rest!</p>
    </aside>
  );

  async function save() {
    setBusy(true);
    setError('');
    const result = await contestApi.setTeam(contest.id, choice === 'independent' ? null : choice,
      host ? { judgeId: userId } : { displayName });
    if (!result.success) setError(result.error ?? 'Could not save your team. Please try again.');
    else setChoice('');
    setBusy(false);
  }

  return (
    <details className="baking-team">
      <summary><BakeryStamp shape="cookie" />{host ? 'Manage team' : 'Helped bake? Join a team'}</summary>
      <p>Joining removes any score {host ? 'this judge' : 'you'} gave that build. Other scores stay put.
        {!host && ' Only the host can switch your team.'}</p>
      <div>
        <select aria-label={host ? `Team for ${displayName}` : 'Choose your team'} value={choice}
          disabled={busy} onChange={event => setChoice(event.target.value)}>
          <option value="">Choose a build</option>
          {host && team && <option value="independent">Independent judge</option>}
          {contest.contestants.map(baker => {
            const name = cards.find(card => card.entries[0]?.contestantId === baker.id)?.entries[0]?.name;
            return <option key={baker.id} value={baker.id} disabled={team?.id === baker.id}>
              {name ? `${name} · ${baker.displayName}` : baker.displayName}
            </option>;
          })}
        </select>
        <button type="button" className="btn btn--primary" disabled={!choice || busy} onClick={save}>
          {busy ? 'Saving…' : host ? 'Save team' : 'Join team'}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
