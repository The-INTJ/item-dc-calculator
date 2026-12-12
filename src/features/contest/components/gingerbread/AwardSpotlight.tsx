import { podiumLabels, type GingerbreadAwards } from '../../lib/presentation/gingerbreadAwards';
import { BakeryStamp } from './BakeryStamp';
import { CandyBurst } from './CandyShower';

function Rosette({ shape }: { shape: string }) {
  return (
    <div className="sugar-rosette" aria-hidden="true">
      <i /><i />
      <div><BakeryStamp shape={shape} /></div>
      <span /><span /><span /><span />
    </div>
  );
}

/** No future winner or category is mounted on a waiting screen. */
export function AwardSpotlight({ awards, step, display }: { awards: GingerbreadAwards; step: number; display: boolean }) {
  const { categories, podium } = awards;
  const index = Math.floor((step - 1) / 2);
  const category = categories[index];
  const place = podium.length - 1 - (index - categories.length);
  const title = category?.category.label ?? podiumLabels[place];
  const winner = step && step % 2 === 0 ? category?.winner ?? podium[place] : undefined;
  const icon = category?.category.id ?? (step === 0 ? 'cookie' : place === 0 ? 'crown' : 'star');
  const eyebrow = !step ? 'The votes are in' : category ? 'Category award' : 'Overall top three';
  return (
    <div className="sugar-stage" data-champion={place === 0 && winner ? true : undefined} aria-live="polite" aria-atomic="true">
      {display && winner && <CandyBurst key={step} grand={place === 0} />}
      <div key={index} className="sugar-stage__center">
        <Rosette shape={icon} />
        <p className="sugar-stage__ribbon">{eyebrow}</p>
        <h2>{step === 0 ? 'Gather ’round, bakers!' : title}</h2>
        {winner ? <div className="sugar-stage__winner">
          <strong>{winner.name}</strong><p>by {winner.baker}</p>
        </div> : <p className="sugar-stage__suspense">
          {!step ? 'The host has the envelope. Please don’t eat it.' : 'And the winner is…'}
        </p>}
      </div>
    </div>
  );
}
