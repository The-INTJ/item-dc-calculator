import type { Contest, Matchup } from '@/contest/contexts/contest/contestTypes';
import { buildDisplayModel } from '@/contest/lib/presentation/displayModel';
import { DisplayBracket } from './DisplayBracket';
import { JudgingDisplay } from '../simultaneous/JudgingDisplay';
import { gingerbreadFinal } from '../../lib/presentation/gingerbreadAwards';
import { GingerbreadAwards } from '../gingerbread/GingerbreadAwards';
import { DisplaySounds } from '../gingerbread/DisplaySounds';
import { PartyMotion } from '../gingerbread/PartyMotion';

interface ContestDisplayProps {
  contest: Contest;
  matchups: Matchup[];
}

export function ContestDisplay({ contest, matchups }: ContestDisplayProps) {
  const screen = <Broadcast contest={contest} matchups={matchups} />;
  return contest.config?.theme === 'gingerbread' ? <PartyMotion>{screen}</PartyMotion> : screen;
}

function Broadcast({ contest, matchups }: ContestDisplayProps) {
  const final = gingerbreadFinal(contest, matchups);
  if (final) return <GingerbreadAwards key={contest.id} contest={contest} final={final} display />;
  if (contest.scoringMode === 'simultaneous') return <JudgingDisplay contest={contest} cards={matchups} />;
  const model = buildDisplayModel(contest, matchups);
  const soundControl = model.contestKind === 'gingerbread' && <DisplaySounds contest={contest} cards={matchups} />;

  return (
    <div className="contest-display-page">
      <DisplayBracket model={model} soundControl={soundControl} />
    </div>
  );
}
