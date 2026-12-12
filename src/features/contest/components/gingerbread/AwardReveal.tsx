'use client';

import { useEffect, useState } from 'react';
import { playCue, unlockSound } from '../../lib/gingerbreadSounds';
import type { GingerbreadAwards } from '../../lib/presentation/gingerbreadAwards';
import { formatAverage } from '../../lib/presentation/judgingTable';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { BakeryStamp } from './BakeryStamp';

function CategoryWinners({ categories, beat }: Pick<GingerbreadAwards, 'categories'> & { beat: number }) {
  return (
    <section aria-label="Category winners">
      <h2>Category winners</h2>
      <ul className="bakery-awards__categories">
        {categories.map(({ category, winner }, index) => (
          <li key={category.id} data-revealed={index < beat || undefined}>
            <h3><BakeryStamp shape={category.id} />{category.label}</h3>
            {index < beat && <div className="bakery-awards__prize">
              <strong>{winner.name}</strong><p>by {winner.baker}</p>
            </div>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Podium({ podium, shown }: Pick<GingerbreadAwards, 'podium'> & { shown: number }) {
  return (
    <section aria-label="Overall top three">
      <h2>Overall top three</h2>
      <ol className="bakery-awards__podium">
        {podium.map((build, index) => (
          <li key={build.id} data-place={index + 1}>
            {index >= podium.length - shown && <div className="bakery-awards__prize">
              <h3><MaterialSymbol name={index ? 'military_tech' : 'emoji_events'} />
                {['Overall champion', 'Second place', 'Third place'][index]}</h3>
              <strong>{build.name}</strong><p>by {build.baker}</p>
              {build.votes > 0 && <span>{formatAverage(build.overall)} avg</span>}
            </div>}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function AwardReveal({ awards, display }: { awards: GingerbreadAwards; display: boolean }) {
  const { categories, podium } = awards;
  const total = categories.length + podium.length;
  const [beat, setBeat] = useState(1);
  const [paused, setPaused] = useState(false);
  const complete = beat >= total;
  const shown = beat - categories.length;

  useEffect(() => {
    if (paused || complete) return;
    const timer = window.setTimeout(() => setBeat((current) => current + 1), shown < 0 ? 1800 : 2200);
    return () => window.clearTimeout(timer);
  }, [beat, complete, paused, shown]);

  useEffect(() => {
    if (display && total) playCue(beat === total ? 'champion' : shown > 0 ? 'podium' : 'award');
  }, [display, beat, total, shown]);

  function control() {
    unlockSound();
    if (complete) setBeat(1);
    else setPaused(!paused);
  }

  if (!total) return <p role="status">No scores were submitted.</p>;
  return (
    <div className="bakery-awards__reveal">
      <div aria-live="polite" aria-relevant="additions">
        {categories.length > 0 && <CategoryWinners categories={categories} beat={beat} />}
        {shown > 0 && <Podium podium={podium} shown={shown} />}
      </div>
      {display && <button type="button" className="bakery-awards__control" onClick={control}>
        <MaterialSymbol name={complete ? 'replay' : paused ? 'play_arrow' : 'pause'} />
        {complete ? 'Replay awards' : paused ? 'Resume reveal' : 'Pause reveal'}
      </button>}
    </div>
  );
}
