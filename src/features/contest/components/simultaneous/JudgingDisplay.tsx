import Link from 'next/link';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { getEntryLabelPlural } from '../../lib/domain/contestLabels';
import { judgingLabels } from '../../lib/domain/simultaneousJudging';
import { buildJudgingTable, formatAverage } from '../../lib/presentation/judgingTable';
import { BakeryStamp } from '../gingerbread/BakeryStamp';
import { BakeryBoard } from '../gingerbread/BakeryBoard';
import { CandyBurst, CandyShower } from '../gingerbread/CandyShower';
import { DisplayControls } from '../gingerbread/DisplayControls';
import { MaterialSymbol } from '../ui/MaterialSymbol';

export function JudgingDisplay({ contest, cards }: { contest: Contest; cards: Matchup[] }) {
  const { rows, final, ballots } = buildJudgingTable(contest, cards);
  const phase = contest.judgingPhase ?? 'setup';
  const bakery = contest.config?.theme === 'gingerbread';
  const plural = getEntryLabelPlural(contest.config);
  const heading = final ? 'Final standings' : phase === 'closed' ? 'Gathering the results…' : 'Judging table';
  const winners = rows.filter((row) => row.rank === 1);
  const winnerLabel = winners.length > 2 ? `Shared first place · ${winners.length} ${plural.toLowerCase()}`
    : `${winners.length === 2 ? 'Joint winners' : 'Winner'} · ${winners.map((r) => r.title).join(' & ')}`;
  return (
    <div className="judging-display" data-bakery={bakery || undefined} data-phase={phase}>
      {bakery && phase === 'open' && <><CandyShower /><CandyBurst grand /></>}
      <header className="judging-display__mast">
        <div><p className="judging-display__phase">{bakery ? <BakeryStamp shape="birthday" /> : <MaterialSymbol name="sensors" />}
          {judgingLabels[phase]}</p>
          <h1>{contest.name}</h1>
          <p key={phase}>{bakery && phase === 'setup' ? "All your friend's houses (or the lack thereof) are here!"
            : bakery && phase === 'open' ? <>Judging is open! <s>Harshly</s> rate your friends!</>
            : phase === 'setup' ? `Meet the ${plural.toLowerCase()} as they arrive.` : phase === 'open'
            ? 'Choose any scorecard on your phone. Every entry is open.' : 'Judging is complete.'}</p>
        </div>
        {bakery && <DisplayControls contest={contest} cards={cards} />}
        <Link href={`/contest/${encodeURIComponent(contest.id)}`} className="judging-display__join">
          <MaterialSymbol name="smartphone" /> {phase === 'closed' ? 'Open contest' : bakery ? phase === 'setup' ? 'Join the party' : 'Open sugar ballots' : 'Open scorecards'}
        </Link>
      </header>
      {bakery ? phase === 'closed' ? <p role="status">Gathering the awards…</p>
        : <BakeryBoard contest={contest} rows={rows} ballots={ballots} />
        : <section className="judging-display__board" aria-labelledby="table-display-title">
        <header><h2 id="table-display-title">{heading}</h2>
          <span>{rows.length} {rows.length === 1 ? (contest.config?.entryLabel || 'Entry') : plural} · {ballots} {ballots === 1 ? 'scorecard' : 'scorecards'} saved</span>
        </header>
        {final && <p className="judging-display__winner" role="status">
          <MaterialSymbol name="emoji_events" /> {winners.length ? winnerLabel : 'No scores were submitted.'}
        </p>}
        {!rows.length && <p className="judging-display__empty">Waiting for the first entry to join the table.</p>}
        <ul className="judging-display__grid">{rows.map(({ contestantId, title, creator, votes, average, rank }) => (
          <li key={contestantId} data-winner={rank === 1 || undefined}>
            <div className="judging-display__mark">{final && rank ? <strong>#{rank}</strong>
              : <MaterialSymbol name="ballot" />}</div>
            <div><h3>{title}</h3><p>by {creator}</p></div>
            <div className="judging-display__tally" key={votes}>
              {final ? <strong>{average === null ? 'Unscored' : `${formatAverage(average)} avg`}</strong>
                : phase === 'setup' ? 'On the table' : `${votes} ${votes === 1 ? 'scorecard' : 'scorecards'}`}
            </div>
          </li>
        ))}</ul>
      </section>}
    </div>
  );
}
