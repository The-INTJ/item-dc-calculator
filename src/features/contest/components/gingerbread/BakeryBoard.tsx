'use client';

import type { CSSProperties } from 'react';
import { useMovingCards } from '../simultaneous/useMovingCards';
import type { Contest } from '../../contexts/contest/contestTypes';
import { judgingProgress, type JudgingTableRow } from '../../lib/presentation/judgingTable';
import { getEntryLabel, getEntryLabelPlural } from '../../lib/domain/contestLabels';
import { BakeryStamp } from './BakeryStamp';
import { BuildStatusBadge, BuildStatusMark } from './BuildStatusBadge';

interface Props {
  contest: Contest;
  rows: JudgingTableRow[];
  ballots: number;
}

function IcingBar({ count, total, label }: { count: number; total: number; label: string }) {
  const width = total ? `${100 * count / total}%` : '0%';
  return (
    <div className="icing-bar" role="progressbar" aria-label={label} aria-valuemin={0}
      aria-valuenow={count} aria-valuemax={total || 1} aria-valuetext={total ? `${count} of ${total}` : 'Waiting for judges'}>
      <div style={{ width }} data-full={total > 0 && count === total || undefined} />
    </div>
  );
}

function BuildCard({ row, judges, open }: { row: JudgingTableRow; judges: number; open: boolean }) {
  const { title, creator, votes, card } = row;
  const status = card?.entries[0].buildStatus;
  const finished = status === 'done';
  return (
    <article className="sugar-build" data-finished={finished || undefined}>
      <div className="sugar-build__mark">
        <BakeryStamp shape={finished ? 'cookie' : 'construction'} />
        {open && <BuildStatusBadge status={status} />}
      </div>
      <div><h3>{title}</h3><p>by {creator}</p></div>
      {open ? <div className="sugar-build__votes">
        <span key={votes}>{votes} {votes === 1 ? 'ballot' : 'ballots'}</span>
        <IcingBar count={votes} total={Math.max(votes, judges - row.teamSize)} label={`Ballots for ${title}`} />
      </div> : <div className="sugar-build__status" key={status}>
        <BuildStatusMark done={finished} />{finished ? 'Done' : 'Being constructed'}
      </div>}
    </article>
  );
}

export function BakeryBoard({ contest, rows, ballots }: Props) {
  const { judges, expected, done } = judgingProgress(contest, rows);
  const open = contest.judgingPhase === 'open';
  const label = rows.length === 1 ? getEntryLabel(contest.config) : getEntryLabelPlural(contest.config);
  const grid = useMovingCards(rows.map((row) => row.contestantId).join('|'));
  const columns = rows.length ? Math.ceil(rows.length / Math.ceil(rows.length / 5)) : 1;
  return (
    <section className="judging-display__board sugar-board" aria-labelledby="table-display-title">
      <header>
        <h2 id="table-display-title">{open ? <>Judgement time <em>(biblical)</em></> : 'Under construction'}</h2>
        <span>{open ? <>{judges} {judges === 1 ? 'judge' : 'judges'} · <b>{ballots} / {expected}</b> sugar ballots</>
          : <>{rows.length} {label.toLowerCase()} · <b>{done}</b> done</>}</span>
      </header>
      {rows.length > 0 && <IcingBar count={open ? ballots : done} total={open ? expected : rows.length}
        label={open ? 'Sugar ballots received' : 'Builds done'} />}
      {!rows.length && <p className="judging-display__empty">No builds yet. Someone pass the icing.</p>}
      <ul className="sugar-board__grid" ref={grid} style={{ '--columns': columns } as CSSProperties}>
        {rows.map((row, i) => <li key={row.contestantId} data-build={row.contestantId}
          style={{ '--delay': `${Math.min(i, 12) * 55}ms` } as CSSProperties}>
          <BuildCard row={row} judges={judges} open={open} />
        </li>)}
      </ul>
    </section>
  );
}
