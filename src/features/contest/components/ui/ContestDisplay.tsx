import type { Contest, Matchup } from '@/contest/contexts/contest/contestTypes';
import { buildDisplayModel } from '@/contest/lib/presentation/displayModel';
import { DisplayBracket } from './DisplayBracket';
import { TastingDisplay } from '../mixology/TastingDisplay';
import { JudgingDisplay } from '../simultaneous/JudgingDisplay';
import { partyFinal } from '../../lib/presentation/partyAwards';
import { PartyAwards } from '../party/PartyAwards';
import { DisplayControls } from '../party/DisplayControls';
import { PartyMotion } from '../party/PartyMotion';

interface ContestDisplayProps {
  contest: Contest;
  matchups: Matchup[];
}

export function ContestDisplay({ contest, matchups }: ContestDisplayProps) {
  const screen = <Broadcast contest={contest} matchups={matchups} />;
  return contest.config?.theme ? <PartyMotion>{screen}</PartyMotion> : screen;
}

function Broadcast({ contest, matchups }: ContestDisplayProps) {
  const final = partyFinal(contest, matchups);
  if (final) return <PartyAwards key={contest.id} contest={contest} final={final} display />;
  if (contest.scoringMode === 'simultaneous') {
    const Display = contest.config?.theme === 'mixology' ? TastingDisplay : JudgingDisplay;
    return <Display contest={contest} cards={matchups} />;
  }
  const model = buildDisplayModel(contest, matchups);
  const controls = contest.config?.theme && <DisplayControls contest={contest} cards={matchups} />;

  return (
    <div className="contest-display-page" data-mixology={contest.config?.theme === 'mixology' || undefined}>
      <DisplayBracket model={model} controls={controls} />
    </div>
  );
}
