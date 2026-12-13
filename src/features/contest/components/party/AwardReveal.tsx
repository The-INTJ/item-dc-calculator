'use client';

import { useEffect, useState } from 'react';
import { playCue, unlockSound } from '../../lib/partySounds';
import { podiumLabels, type PartyAwards } from '../../lib/presentation/partyAwards';
import { AwardSpotlight } from './AwardSpotlight';
import { CandyBurst } from '../gingerbread/CandyShower';
import { formatAverage } from '../../lib/presentation/judgingTable';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { TastingIcon } from '../mixology/MixologyArt';
import { BakeryStamp } from '../gingerbread/BakeryStamp';

function CategoryWinners({ categories, beat, mix }: Pick<PartyAwards, 'categories'> & { beat: number; mix: boolean }) {
  return (
    <section aria-label="Category winners">
      <h2>Category winners</h2>
      <ul className="bakery-awards__categories">
        {categories.map(({ category, winner }, index) => (
          <li key={category.id} data-revealed={index < beat || undefined}>
            <h3>{mix ? <TastingIcon shape={category.id} /> : <BakeryStamp shape={category.id} />}{category.label}</h3>
            {index < beat && <div className="bakery-awards__prize">
              <strong>{winner.name}</strong><p>by {winner.baker}</p>
            </div>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Podium({ podium, shown }: Pick<PartyAwards, 'podium'> & { shown: number }) {
  return (
    <section aria-label="Overall top three">
      <h2>Overall top three</h2>
      <ol className="bakery-awards__podium">
        {podium.map((build, index) => (
          <li key={build.id} data-place={index + 1}>
            {index >= podium.length - shown && <div className="bakery-awards__prize">
              <h3><MaterialSymbol name={index ? 'military_tech' : 'emoji_events'} />
                {podiumLabels[index]}</h3>
              <strong>{build.name}</strong><p>by {build.baker}</p>
              {build.votes > 0 && <span>{formatAverage(build.overall)} avg</span>}
            </div>}
          </li>
        ))}
      </ol>
    </section>
  );
}

interface RevealProps {
  awards: PartyAwards;
  display: boolean;
  step?: number;
  mix: boolean;
}

export function AwardReveal({ awards, display, step, mix }: RevealProps) {
  const { categories, podium } = awards;
  const total = categories.length + podium.length;
  const [automaticBeat, setBeat] = useState(1);
  const prompted = step !== undefined;
  const beat = prompted ? Math.floor(step / 2) : automaticBeat;
  const [paused, setPaused] = useState(false);
  const complete = beat >= total;
  const shown = beat - categories.length;

  useEffect(() => {
    if (prompted || paused || complete) return;
    const timer = window.setTimeout(() => setBeat((current) => current + 1), shown < 0 ? 1800 : 2200);
    return () => window.clearTimeout(timer);
  }, [beat, complete, paused, shown, prompted]);

  useEffect(() => {
    if (!display || !total || step === 0) return;
    if (prompted && step > total * 2) return;
    playCue(step && step % 2 ? 'suspense' : complete ? 'champion' : shown > 0 ? 'podium' : 'award');
  }, [display, beat, total, shown, complete, step, prompted]);

  function control() {
    unlockSound();
    if (complete) setBeat(1);
    else setPaused(!paused);
  }

  if (!total) return <p role="status">No scores were submitted.</p>;
  if (prompted && step <= total * 2) return <AwardSpotlight mix={mix} awards={awards} step={step} display={display} />;
  return (
    <div className="bakery-awards__reveal" data-crowned={complete || undefined}>
      {display && !prompted && <CandyBurst key={beat} grand={complete} />}
      <div aria-live="polite" aria-relevant="additions">
        {categories.length > 0 && <CategoryWinners mix={mix} categories={categories} beat={beat} />}
        {shown > 0 && <Podium podium={podium} shown={shown} />}
      </div>
      {display && !prompted && <button type="button" className="bakery-awards__control" onClick={control}>
        <MaterialSymbol name={complete ? 'replay' : paused ? 'play_arrow' : 'pause'} />
        {complete ? 'Replay awards' : paused ? 'Resume reveal' : 'Pause reveal'}
      </button>}
    </div>
  );
}
