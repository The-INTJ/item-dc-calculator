import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { getEntryLabel, getEntryLabelPlural } from '../../lib/domain/contestLabels';
import { buildJudgingTable, formatAverage } from '../../lib/presentation/judgingTable';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { Glass } from '../mixology/Glass';
import { BuildStatusBadge } from '../gingerbread/BuildStatusBadge';
import type { useUserVotesForContest } from '../../lib/hooks/useUserVotesForContest';

interface Props {
  contest: Contest;
  cards: Matchup[];
  ballots: ReturnType<typeof useUserVotesForContest>;
  onScore: (id: string) => void;
  teamId?: string;
}

export function JudgingTable({ contest, cards, ballots, onScore, teamId }: Props) {
  const { rows, final } = buildJudgingTable(contest, cards);
  const label = getEntryLabel(contest.config).toLowerCase();
  const plural = getEntryLabelPlural(contest.config).toLowerCase();
  const phase = contest.judgingPhase ?? 'setup';
  const bakery = contest.config?.theme === 'gingerbread';
  const mix = contest.config?.theme === 'mixology';
  if (phase === 'closed' && (bakery || mix)) {
    return <p role="status">Gathering the awards…</p>;
  }
  const eligible = rows.filter(row => row.contestantId !== teamId);
  const done = eligible.filter(row => row.card && ballots.votedMatchupIds.has(row.card.id)).length;
  return (
    <section className="judging-table" aria-labelledby="judging-table-title">
      <header><div>
        <h2 id="judging-table-title">{mix ? (phase === 'setup' ? 'On the menu' : 'Tasting cards')
          : bakery ? (phase === 'setup' ? 'Under construction' : 'Sugar ballots')
          : phase === 'closed' ? 'Final standings' : 'Judging table'}</h2>
        <p>{bakery && phase === 'setup' ? 'The icing can set while we wait for the host to open judging.'
          : phase === 'setup' ? `The host will open all ${plural} for scoring together.` : phase === 'closed'
          ? final ? 'Ranked by average score. Equal scores share a place.' : 'Gathering the final scores…'
          : teamId && !eligible.length ? 'You’re first! Wait for another build to judge.'
          : done === eligible.length && done > 0 ? 'All scored! You can edit your scores until judging closes.'
          : teamId ? 'Judge the other builds. Your own team sits this one out.'
          : bakery ? `Pick any ${label}, even one in progress. You can edit your scores until judging closes.`
          : `Pick any ${label} to score. Each scorecard saves separately.`}</p>
      </div>{phase === 'open' && <strong role="status">{ballots.scores ? `${done} of ${eligible.length} scored` : 'Loading your ballots…'}</strong>}</header>
      {(bakery || mix) && phase === 'open' && eligible.length > 0 && ballots.scores &&
        <progress className={mix ? 'mix-meter' : 'sugar-meter'} aria-label={mix ? 'Your tasting cards' : 'Your sugar ballots'} value={done} max={eligible.length} />}
      {phase === 'open' && ballots.error && <p role="alert">Could not load your saved scores. <button type="button" onClick={ballots.refresh}>Try again</button></p>}
      {!rows.length && <p>Registered {plural} will appear here.</p>}
      <ul>{rows.map(({ contestantId, rosterIndex, card, title, creator, description, average, rank }) => {
        const scored = card && ballots.votedMatchupIds.has(card.id);
        return <li key={contestantId} data-tasted={mix && scored || undefined}>
          {mix && <Glass index={rosterIndex} />}
          <div><h3>{title}</h3><span>by {creator}</span>
            {bakery && card && <BuildStatusBadge status={card.entries[0].buildStatus} />}
            {description && <p>{description}</p>}</div>
          {teamId === contestantId && <span className="team-label">Your team · Outside judges only</span>}
          {phase === 'open' && teamId !== contestantId && card && <button type="button" className={scored ? 'btn btn--secondary' : 'btn btn--primary'}
            aria-label={`${scored ? 'Edit score for' : 'Score'} ${title}`} disabled={card.phase !== 'shake' || !ballots.scores || ballots.error} onClick={() => onScore(card.id)}>
            <MaterialSymbol name={scored ? 'check_circle' : 'edit_square'} />{scored ? 'Edit score' : 'Score'}
          </button>}
          {final && <strong>{rank && average !== null ? `#${rank} · ${formatAverage(average)} avg` : 'Unscored'}</strong>}
        </li>;
      })}</ul>
    </section>
  );
}
