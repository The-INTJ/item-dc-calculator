'use client';

import { MixologyArt } from '../mixology/MixologyArt';
import Link from 'next/link';
import type { Contest } from '@/contest/contexts/contest/contestTypes';
import { getContestantLabel, getContestantLabelPlural } from '@/contest/lib/domain/contestLabels';
import styles from './FeaturedContestCard.module.scss';
import { contestFormatLabel } from '@/contest/lib/domain/simultaneousJudging';

interface FeaturedContestCardProps {
  contest: Contest;
}

export default function FeaturedContestCard({ contest }: FeaturedContestCardProps) {
  const contestantCount = contest.contestants?.length ?? 0;

  return (
    <div className={styles.card} data-bakery-featured={contest.config?.theme === 'gingerbread' || undefined}>
      {contest.config?.theme === 'mixology' && <MixologyArt />}
      <p className={styles.eyebrow}>Featured contest</p>
      <h1 className={styles.name}>{contest.name}</h1>
      {contest.config?.topic && <p className={styles.topic}>{contest.config.topic}</p>}
      <span className={styles.meta}>
        {contestantCount} {(contestantCount === 1 ? getContestantLabel(contest.config) : getContestantLabelPlural(contest.config)).toLowerCase()} / {contestFormatLabel(contest)}
      </span>
      <Link href={`/contest/${contest.id}`} className={styles.cta}>
        View Contest
      </Link>
    </div>
  );
}
