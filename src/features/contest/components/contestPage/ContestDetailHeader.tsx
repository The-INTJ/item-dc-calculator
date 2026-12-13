'use client';

import { Button } from '@/components/ui';
import type { Contest } from '../../contexts/contest/contestTypes';
import { getContestantLabel, getContestantLabelPlural } from '../../lib/domain/contestLabels';
import { contestFormatLabel } from '../../lib/domain/simultaneousJudging';
import { PartyInvitation } from '../party/PartyInvitation';

interface ContestDetailHeaderProps {
  contest: Contest;
  contestId: string;
}

/** Title block: what the contest is, how big it is, and the way to the big screen. */
export function ContestDetailHeader({ contest, contestId }: ContestDetailHeaderProps) {
  if (contest.config?.theme) return <PartyInvitation contest={contest} />;
  const topic = contest.config?.topic ?? 'Contest';
  const contestantLabel = getContestantLabel(contest.config);
  const contestantCount = contest.contestants?.length ?? 0;

  return (
    <section className="contest-detail-header">
      <div className="contest-detail-header__meta">
        <span className="eyebrow">{topic}</span>
        <span aria-hidden="true">/</span>
        <span className="muted">Live updates</span>
      </div>
      <h1>{contest.name}</h1>
      <p>
        {contestFormatLabel(contest)} / {contestantCount} {(contestantCount === 1 ? contestantLabel : getContestantLabelPlural(contest.config)).toLowerCase()}
      </p>
      <Button
        href={`/contest/${contestId}/display`}
        variant="secondary"
        size="sm"
      >
        Display mode
      </Button>
    </section>
  );
}
