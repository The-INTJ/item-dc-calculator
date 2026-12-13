import Link from 'next/link';
import { TastingIcon } from '../mixology/MixologyArt';
import { BakeryStamp } from '../gingerbread/BakeryStamp';
import type { HomepageContestRow } from '@/contest/lib/presentation/buildHomepageView';

interface ContestRowProps {
  row: HomepageContestRow;
}

export default function ContestRow({ row }: ContestRowProps) {
  return (
    <li>
      <Link href={row.href} className="contest-list-row" data-bakery={row.theme === 'gingerbread' || undefined} data-mixology={row.theme === 'mixology' || undefined}>
        <span className="contest-list-row__avatar" aria-hidden="true">
          {row.theme === 'mixology' ? <TastingIcon shape="glass" /> : row.theme === 'gingerbread' ? <BakeryStamp shape="construction" /> : row.initials}
        </span>
        <span className="contest-list-row__body">
          <span className="contest-list-row__name">{row.name}</span>
          <span className="contest-list-row__meta">
            {row.formatLabel} / {row.contestantCount} {row.contestantLabel}
          </span>
        </span>
        {row.statusBadge && (
          <span
            className={`contest-status-badge contest-status-badge--${row.statusBadge.variant}`}
          >
            {row.statusBadge.label}
          </span>
        )}
      </Link>
    </li>
  );
}
