'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Contest } from '@/contest/contexts/contest/contestTypes';
import { getContestantLabel, getContestantLabelPlural } from '@/contest/lib/domain/contestLabels';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { BakeryStamp } from './BakeryStamp';

export function GingerbreadInvitation({ contest }: { contest: Contest }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const partyPath = `/contest/${encodeURIComponent(contest.id)}`;
  const bakers = contest.contestants.length;
  const rounds = contest.rounds?.length ?? 0;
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
        <p className="bakery-kicker"><BakeryStamp shape="birthday" /> Happy birthday!</p>
        <h1>{contest.name}</h1>
        <p className="bakery-invitation__counts">{bakers} {bakerLabel.toLowerCase()} <span>·</span> {rounds} {rounds === 1 ? 'round' : 'rounds'}</p>
        <div className="bakery-links">
          <Link href={`${partyPath}/display`}><MaterialSymbol name="live_tv" /> Display mode</Link>
          <button type="button" onClick={copyInvite}>
            <MaterialSymbol name="link" /> {copyState === 'copied' ? 'Link copied' : 'Copy party link'}
          </button>
        </div>
        {copyState === 'manual' && <label className="bakery-copy-link">Party link
          <input readOnly value={new URL(partyPath, window.location.origin).href} onFocus={(event) => event.target.select()} />
        </label>}
        <span className="bakery-sr-only" role="status">{copyState === 'copied' ? 'Party link copied' : ''}</span>
      </div>
      <Image className="bakery-invitation__photo" src="/contest/gingerbread/birthday-cottage.webp"
        alt="A birthday candle glows on an icing-trimmed gingerbread cottage." width={960} height={640}
        sizes="(max-width: 620px) 100vw, 450px" unoptimized />
    </header>
  );
}
