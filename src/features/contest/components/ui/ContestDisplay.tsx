import type { Contest, Matchup } from '@/contest/contexts/contest/contestTypes';
import { buildDisplayModel } from '@/contest/lib/presentation/displayModel';
import { DisplayBracket } from './DisplayBracket';
import { JudgingDisplay } from '../simultaneous/JudgingDisplay';

interface ContestDisplayProps {
  contest: Contest;
  matchups: Matchup[];
}

export function ContestDisplay({ contest, matchups }: ContestDisplayProps) {
  if (contest.scoringMode === 'simultaneous') return <JudgingDisplay contest={contest} cards={matchups} />;
  const model = buildDisplayModel(contest, matchups);

  return (
    <div className="contest-display-page">
      <DisplayBracket model={model} />
    </div>
  );
}
