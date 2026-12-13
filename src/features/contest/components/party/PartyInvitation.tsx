'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Contest } from '@/contest/contexts/contest/contestTypes';
import { getContestantLabel, getContestantLabelPlural } from '@/contest/lib/domain/contestLabels';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { MixologyArt, TastingIcon } from '../mixology/MixologyArt';
import { BakeryStamp } from '../gingerbread/BakeryStamp';
import { unlockSound } from '../../lib/partySounds';
import { contestFormatLabel } from '@/contest/lib/domain/simultaneousJudging';

export function PartyInvitation({ contest }: { contest: Contest }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const partyPath = `/contest/${encodeURIComponent(contest.id)}`;
  const mix = contest.config?.theme === 'mixology';
  const bakers = contest.contestants.length;
  const bakerLabel = bakers === 1 ? getContestantLabel(contest.config) : getContestantLabelPlural(contest.config);

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(new URL(partyPath, window.location.origin).href);
      setCopyState('copied');
    } catch {
      setCopyState('manual');
    }
  }

  return (
    <header className="bakery-invitation">
      <div className="bakery-invitation__copy">
        <p className="bakery-kicker">{mix ? <><TastingIcon shape="glass" /> {contest.config?.topic}</> : <><BakeryStamp shape="birthday" /> Happy birthday!</>}</p>
        <h1>{contest.name}</h1>
        <p className="bakery-invitation__counts">{bakers} {bakerLabel.toLowerCase()} <span>·</span> {contestFormatLabel(contest)}</p>
        <div className="bakery-links">
          <Link href={`${partyPath}/display`} onClick={unlockSound}><MaterialSymbol name="live_tv" /> Display mode</Link>
          <button type="button" onClick={copyInvite}>
            <MaterialSymbol name="link" /> {copyState === 'copied' ? 'Link copied' : 'Copy party link'}
          </button>
        </div>
        {copyState === 'manual' && <label className="bakery-copy-link">Party link
          <input readOnly value={new URL(partyPath, window.location.origin).href} onFocus={(event) => event.target.select()} />
        </label>}
        <span className="bakery-sr-only" role="status">{copyState === 'copied' ? 'Party link copied' : ''}</span>
      </div>
      {mix ? <MixologyArt /> : <picture className="bakery-invitation__art">
        <source media="(max-width: 620px)" srcSet="/contest/gingerbread/birthday-cookie-village.webp" width={1872} height={720} />
        <Image className="bakery-invitation__photo" src="/contest/gingerbread/birthday-cookie-cottage.webp"
          alt="A hand-painted gingerbread cottage with scalloped icing and a little cookie visitor by the door."
          width={1024} height={1024} unoptimized />
      </picture>}
    </header>
  );
}
