'use client';

import type { EntrySummary } from '../../../lib/presentation/uiMappings';
import { BuildStatusBadge } from '../../gingerbread/BuildStatusBadge';

interface VoteEntryChipsProps {
  bakery: boolean;
  entries: EntrySummary[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

/** Numbered chips for jumping between the entries on this matchup. */
export function VoteEntryChips({ bakery, entries, activeIndex, onSelect }: VoteEntryChipsProps) {
  return (
    <nav className="vote-sheet__entry-chips" aria-label="Entries">
      {entries.map((entry, index) => (
        <button
          key={entry.id}
          type="button"
          aria-pressed={index === activeIndex}
          className={`vote-sheet__entry-chip${index === activeIndex ? ' vote-sheet__entry-chip--active' : ''}`}
          onClick={() => onSelect(index)}
        >
          <span>{index + 1}. {entry.name ?? entry.creatorName}</span>
          {bakery && <BuildStatusBadge status={entry.buildStatus} />}
        </button>
      ))}
    </nav>
  );
}
