'use client';

import { useEffect, useRef } from 'react';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { playCue } from '../../lib/gingerbreadSounds';
import { SoundToggle } from './SoundToggle';

export function DisplaySounds({ contest, cards }: { contest: Contest; cards: Matchup[] }) {
  const count = cards.reduce((sum, card) => sum + card.entries.reduce((n, entry) => n + (entry.voteCount ?? 0), 0), 0);
  const open = cards.filter((card) => card.phase === 'shake').map((card) => card.id).sort().join(',');
  const bakers = contest.contestants.length;
  const previous = useRef({ id: contest.id, count, open, bakers });

  useEffect(() => {
    const last = previous.current;
    previous.current = { id: contest.id, count, open, bakers };
    if (last.id !== contest.id) return;
    if (bakers > last.bakers) playCue('arrival');
    else if (open && last.open !== open) playCue('open');
    else if (count > last.count) playCue('tally');
  }, [contest.id, open, count, bakers]);

  return <SoundToggle />;
}
