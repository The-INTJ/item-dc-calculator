import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import type { Contest } from '../../contexts/contest/contestTypes';
import { loadProvider } from '../../lib/backend/serverProvider';
import { judgingLabels } from '../../lib/domain/simultaneousJudging';
import { BakeryStamp } from './BakeryStamp';
import { MaterialSymbol } from '../ui/MaterialSymbol';

type Provider = Awaited<ReturnType<typeof loadProvider>>;

async function partySummary(provider: Provider, contest: Contest) {
  const { id, name, contestants, judgingPhase, scoringMode, rounds } = contest;
  const href = `/contest/${encodeURIComponent(id)}`;
  const bakers = contestants.length;
  const summary = { href, name, bakers, slug: contest.slug };
  if (scoringMode === 'simultaneous') {
    return { ...summary, closed: judgingPhase === 'closed', label: judgingLabels[judgingPhase ?? 'setup'] };
  }
  const last = rounds?.at(-1);
  if (!last) return { ...summary, closed: false, label: 'Getting ready' };
  const result = await provider.matchups.listByRound(id, last.id);
  const final = result.success && result.data?.length === 1 ? result.data[0] : undefined;
  const closed = final?.phase === 'scored' && !!final.winnerEntryId;
  return { ...summary, closed, label: closed ? 'Final results' : 'Bracket' };
}

type Party = Awaited<ReturnType<typeof partySummary>>;

function PartyLinks({ parties }: { parties: Party[] }) {
  return <ul className="jury-choices">{parties.map(({ href, name, bakers, label, slug }) => (
    <li key={href}>
      <Link href={href} prefetch={false}>
        <BakeryStamp shape="construction" />
        <span><strong>{name}</strong>{label} · {bakers} {bakers === 1 ? 'baker' : 'bakers'}
          {parties.some(p => p.name === name && p.href !== href) && <small>/{slug}</small>}
        </span>
        <MaterialSymbol name="arrow_forward" />
      </Link>
    </li>
  ))}</ul>;
}

/** Resolve the printed invitation on each scan, before guests need a session. */
export async function GingerbreadJoin() {
  const provider = await loadProvider();
  const result = await provider.contests.list();
  const parties = await Promise.all((result.data ?? [])
    .filter(contest => contest.config?.theme === 'gingerbread')
    .map(contest => partySummary(provider, contest)));
  const current = parties.filter(party => !party.closed);
  const past = parties.filter(party => party.closed);
  if (current.length === 1) redirect(current[0].href);

  return (
    <div className="contest-detail-page jury-lobby" data-bakery>
      <header>
        <Image src="/contest/gingerbread/birthday-cookie-village.webp" width={1872} height={720} alt="" unoptimized />
        <h1>{current.length ? 'Pick your gingerbread party' : 'Join the gingerbread jury'}</h1>
      </header>
      {current.length ? <PartyLinks parties={current} /> : <div>
        <p>{result.success ? 'No party is open yet. Give the icing a minute.' : 'We couldn’t load the parties. Please try again.'}</p>
        <a className="btn btn--primary" href="?join=gingerbread">Check again</a>
      </div>}
      {past.length > 0 && <details><summary>Past parties and results</summary><PartyLinks parties={past} /></details>}
      <Link href="/contests">All contests</Link>
    </div>
  );
}
