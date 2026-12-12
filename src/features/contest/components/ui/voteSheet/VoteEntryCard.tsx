'use client';

import type { EntrySummary } from '../../../lib/presentation/uiMappings';
import { BuildStatusBadge } from '../../gingerbread/BuildStatusBadge';

interface VoteEntryCardProps {
  entry: EntrySummary;
  isSelfEntry: boolean;
  showBuildStatus: boolean;
  votingClosed: boolean;
}

/** The entry currently being scored, with its creator credited. */
export function VoteEntryCard({ entry, isSelfEntry, showBuildStatus, votingClosed }: VoteEntryCardProps) {
  return (
    <section className="vote-sheet__entry-card">
      <span className="vote-sheet__entry-art" aria-hidden="true" />
      <span className="vote-sheet__entry-copy">
        <strong>{entry.displayName}</strong>
        <span>
          by {entry.creatorName}
          {isSelfEntry && <em className="vote-sheet__self-badge"> · Your entry</em>}
        </span>
        {showBuildStatus && <span className="vote-sheet__build-status" role="status">
          <BuildStatusBadge status={entry.buildStatus} />
          {entry.buildStatus !== 'done' && !isSelfEntry && !votingClosed && 'You can still vote.'}
        </span>}
      </span>
    </section>
  );
}
