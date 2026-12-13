'use client';

import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { getEntryLabel, getEntryLabelPlural } from '../../lib/domain/contestLabels';
import { judgingLabels } from '../../lib/domain/simultaneousJudging';
import { buildJudgingTable, judgingProgress } from '../../lib/presentation/judgingTable';
import { useMovingCards } from '../simultaneous/useMovingCards';
import { DisplayControls } from '../party/DisplayControls';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { Fizz, MixologyArt, TastingIcon } from './MixologyArt';
import { Glass } from './Glass';

export function TastingDisplay({ contest, cards }: { contest: Contest; cards: Matchup[] }) {
  const phase = contest.judgingPhase ?? 'setup';
  const open = phase === 'open';
  const { rows, ballots } = buildJudgingTable(contest, cards);
  const { judges, expected } = judgingProgress(contest, rows);
  const grid = useMovingCards(rows.map(row => row.contestantId).join('|'));
  const named = rows.filter(row => row.card?.entries[0].name.trim()).length;
  const columns = rows.length ? Math.ceil(rows.length / Math.ceil(rows.length / 5)) : 1;
  const label = rows.length === 1 ? getEntryLabel(contest.config) : getEntryLabelPlural(contest.config);
  if (phase === 'closed') return <div className="judging-display" data-mixology role="status">Gathering the awards…</div>;

  return <div className="judging-display" data-mixology data-phase={phase}>
    <Fizz />
    <header className="judging-display__mast">
      <div>
        <p className="judging-display__phase"><TastingIcon shape="glass" />{judgingLabels[phase]}</p>
        <h1>{contest.name}</h1>
        <p>{open ? 'Taste in any order. Scores stay secret until the awards.' : 'Join the tasting or add your signature drink.'}</p>
      </div>
      <DisplayControls contest={contest} cards={cards} />
      <Link href={`/contest/${encodeURIComponent(contest.id)}`} className="judging-display__join">
        <MaterialSymbol name="smartphone" /> {open ? 'Open scorecards' : 'Join the tasting'}
      </Link>
    </header>
    <section className="judging-display__board mix-board" aria-labelledby="table-display-title">
      <header>
        <h2 id="table-display-title">{open ? 'Now tasting' : 'On the menu'}</h2>
        <span>{open ? <>{judges} {judges === 1 ? 'judge' : 'judges'} · <b>{ballots} / {expected}</b> tasting cards</>
          : <>{rows.length} {label.toLowerCase()} · {named} named</>}</span>
      </header>
      {open && <progress aria-label="Tasting cards received" value={ballots} max={expected || 1} />}
      {!rows.length && <div className="mix-board__empty"><MixologyArt /><p>Waiting for the first pour.</p></div>}
      <ul ref={grid} style={{ '--columns': columns } as CSSProperties}>
        {rows.map(({ contestantId, title, creator, votes, rosterIndex }) => (
          <li key={contestantId} data-build={contestantId}>
            <article>
              <Glass index={rosterIndex} />
              <div><h3>{title}</h3><p>by {creator}</p></div>
              {open && <div className="mix-board__tally">
                <span key={votes}>{votes} {votes === 1 ? 'card' : 'cards'}</span>
                <progress aria-label={`Tasting cards for ${title}`} value={votes} max={judges || 1} />
              </div>}
            </article>
          </li>
        ))}
      </ul>
    </section>
  </div>;
}
