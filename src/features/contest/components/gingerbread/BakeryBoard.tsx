'use client';

import { useLayoutEffect, useRef, type CSSProperties } from 'react';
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

/** Reconcile by baker ID so names, badges and icing bars travel together as votes land. */
function useMovingCards(order: string) {
  const grid = useRef<HTMLUListElement>(null);
  const positions = useRef(new Map<string, [number, number]>());
  useLayoutEffect(() => {
    const list = grid.current;
    if (!list) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || list.closest('[data-bakery-still]');
    const next = new Map<string, [number, number]>();
    list.querySelectorAll<HTMLElement>('[data-build]').forEach((item) => {
      const id = item.dataset.build!;
      const previous = positions.current.get(id);
      const x = item.offsetLeft;
      const y = item.offsetTop;
      next.set(id, [x, y]);
      if (still || !previous || !item.animate) return;
      const dx = previous[0] - x;
      const dy = previous[1] - y;
      if (dx || dy) item.animate([
        { transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' },
      ], { duration: 530, easing: 'cubic-bezier(.22,.9,.3,1)' });
    });
    positions.current = next;
  }, [order]);
  return grid;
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
