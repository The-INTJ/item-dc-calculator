'use client';

import Link from 'next/link';
import type { Contest } from '../../contexts/contest/contestTypes';
import { useHistoricalCategoryTotals } from '../../lib/hooks/useHistoricalCategoryTotals';
import { buildPartyAwards, type PartyFinal } from '../../lib/presentation/partyAwards';
import { AwardReveal } from './AwardReveal';
import { SoundToggle } from './SoundToggle';
import { BakeryStamp } from '../gingerbread/BakeryStamp';
import { TastingIcon, Fizz } from '../mixology/MixologyArt';
import { CandyShower } from '../gingerbread/CandyShower';
import { MotionButton } from './PartyMotion';

interface Props {
  contest: Contest;
  final: PartyFinal;
  display?: boolean;
}

export function PartyAwards({ contest, final, display = false }: Props) {
  const mix = contest.config?.theme === 'mixology';
  const { totals, retry } = useHistoricalCategoryTotals(contest.id, final.entries);
  return (
    <section className="bakery-awards" data-bakery={!mix || undefined} data-mixology={mix || undefined}
      data-display={display || undefined} aria-label={mix ? 'Mixology awards' : 'Gingerbread awards'}>
      {display && (mix ? <Fizz /> : <CandyShower />)}
      {display && <header className="bakery-awards__mast">
        <div>
          <p className="bakery-kicker">{mix ? <TastingIcon shape="glass" /> : <BakeryStamp shape="birthday" />} The awards</p>
          <h1>{contest.name}</h1>
        </div>
        <SoundToggle />
        <MotionButton />
        <Link href={`/contest/${encodeURIComponent(contest.id)}`}>Open contest</Link>
      </header>}
      {totals ? <AwardReveal mix={mix} awards={buildPartyAwards(contest, final, totals)} display={display}
        step={contest.promptedAdvance ? (contest.awardStep ?? 0) : undefined} />
        : retry ? <p role="alert">Could not load all scores. <button onClick={retry}>Try again</button></p>
        : <p role="status">Gathering the awards…</p>}
    </section>
  );
}
