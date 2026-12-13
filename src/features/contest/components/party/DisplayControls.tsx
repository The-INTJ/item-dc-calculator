'use client';

import { useEffect, useRef } from 'react';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { playCue } from '../../lib/partySounds';
import { SoundToggle } from './SoundToggle';
import { MotionButton } from './PartyMotion';
import { MixologyCode } from '../mixology/MixologyCode';
import { JoinCode } from '../gingerbread/JoinCode';

export function DisplayControls({ contest, cards }: { contest: Contest; cards: Matchup[] }) {
  const count = cards.reduce((sum, card) => sum + card.entries.reduce((n, entry) => n + (entry.voteCount ?? 0), 0), 0);
  const open = cards.filter((card) => card.phase === 'shake').map((card) => card.id).sort().join(',');
  const bakers = contest.contestants.length;
  const done = cards.reduce((sum, card) => sum + card.entries.filter((entry) => entry.buildStatus === 'done').length, 0);
  const previous = useRef({ id: contest.id, count, open, bakers, done });

  useEffect(() => {
    const last = previous.current;
    previous.current = { id: contest.id, count, open, bakers, done };
    if (last.id !== contest.id) return;
    if (bakers > last.bakers) playCue('arrival');
    else if (open && (contest.scoringMode === 'simultaneous' ? !last.open : last.open !== open)) playCue('open');
    else if (done > last.done) playCue('ready');
    else if (count > last.count) playCue('tally');
  }, [contest.id, contest.scoringMode, open, count, bakers, done]);

  return <><SoundToggle /><MotionButton />{contest.config?.theme === 'mixology'
    ? <MixologyCode key={contest.judgingPhase} id={contest.id} name={contest.name} />
    : <JoinCode key={contest.judgingPhase} />}</>;
}
