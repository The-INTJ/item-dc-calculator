'use client';

import Link from 'next/link';
import type { Contest } from '../../contexts/contest/contestTypes';
import { useHistoricalCategoryTotals } from '../../lib/hooks/useHistoricalCategoryTotals';
import { buildGingerbreadAwards, type GingerbreadFinal } from '../../lib/presentation/gingerbreadAwards';
import { AwardReveal } from './AwardReveal';
import { SoundToggle } from './SoundToggle';
import { BakeryStamp } from './BakeryStamp';

interface Props {
  contest: Contest;
  final: GingerbreadFinal;
  display?: boolean;
}

export function GingerbreadAwards({ contest, final, display = false }: Props) {
  const { totals, retry } = useHistoricalCategoryTotals(contest.id, final.entries);
  return (
    <section className="bakery-awards" data-bakery data-display={display || undefined} aria-label="Gingerbread awards">
      {display && <header className="bakery-awards__mast">
        <div>
          <p className="bakery-kicker"><BakeryStamp shape="birthday" /> The awards</p>
          <h1>{contest.name}</h1>
        </div>
        <SoundToggle />
        <Link href={`/contest/${encodeURIComponent(contest.id)}`}>Open contest</Link>
      </header>}
      {totals ? <AwardReveal awards={buildGingerbreadAwards(contest, final, totals)} display={display} />
        : retry ? <p role="alert">Could not load all scores. <button onClick={retry}>Try again</button></p>
        : <p role="status">Gathering the awards…</p>}
    </section>
  );
}
