import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { useHistoricalCategoryTotals } from '../../lib/hooks/useHistoricalCategoryTotals';
import {
  awardPrompts, buildGingerbreadAwards, gingerbreadFinal, type GingerbreadFinal,
} from '../../lib/presentation/gingerbreadAwards';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { PromptedAdvanceField } from './PromptedAdvanceField';

interface ControlProps {
  contest: Contest;
  busy: boolean;
  save: (updates: Partial<Contest>) => void;
}

function AwardRemote({ contest, final, busy, save }: ControlProps & { final: GingerbreadFinal }) {
  const { totals, retry } = useHistoricalCategoryTotals(contest.id, final.entries);
  if (!totals) return retry
    ? <p role="alert">Could not load awards. <button type="button" onClick={retry}>Try again</button></p>
    : <p role="status">Gathering the awards…</p>;

  const prompts = awardPrompts(buildGingerbreadAwards(contest, final, totals));
  if (!prompts.length) return <p role="status">No scores were submitted.</p>;
  const step = Math.min(contest.awardStep ?? 0, prompts.length);
  const complete = step === prompts.length;

  return (
    <div className="bakery-remote">
      <div role="status" aria-atomic="true">
        <p>{step} of {prompts.length} revealed</p>
        <strong>{complete ? 'That’s a wrap!' : `Up next · ${prompts[step]}`}</strong>
      </div>
      {/* Keep keyboard focus between prompts while blocking repeated presses during a save. */}
      <button type="button" className="button-primary" aria-disabled={busy}
        onKeyDown={e => { if (e.repeat && e.key === 'Enter') e.preventDefault(); }}
        onClick={() => { if (!busy) save({ awardStep: complete ? 0 : step + 1 }); }}>
        {complete ? 'Restart awards' : 'Next'}
        <MaterialSymbol name={complete ? 'replay' : 'arrow_forward'} />
      </button>
    </div>
  );
}

export function AdminAwardControls({ matchups, contest, busy, save }: ControlProps & { matchups: Matchup[] }) {
  const final = contest.promptedAdvance && gingerbreadFinal(contest, matchups);
  return (
    <section className="bakery-controls" aria-label="Award reveal">
      <PromptedAdvanceField checked={!!contest.promptedAdvance} disabled={busy}
        onChange={promptedAdvance => save({ promptedAdvance })} />
      {final && <AwardRemote contest={contest} busy={busy} save={save} final={final} />}
    </section>
  );
}
