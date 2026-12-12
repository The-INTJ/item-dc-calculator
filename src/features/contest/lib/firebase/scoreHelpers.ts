import type { Entry, ScoreBreakdown, ScoreEntry } from '../../contexts/contest/contestTypes';

/** Apply a new vote, replacement, or removal to all entry aggregates together. */
export function applyVoteChange(entry: Entry, previous?: ScoreBreakdown, next?: ScoreBreakdown) {
  const count = entry.voteCount ?? 0;
  entry.voteCount = Math.max(0, count + Number(Boolean(next)) - Number(Boolean(previous)));
  const delta = computeVoteTotal(next ?? {}) - computeVoteTotal(previous ?? {});
  entry.sumScore = (entry.sumScore ?? 0) + delta;

  // A partial total would mislabel a winner. Older entries use their saved ballots at reveal.
  if (!entry.categoryTotals && count > 0) return;
  const totals = { ...entry.categoryTotals };
  for (const key of Object.keys({ ...previous, ...next })) {
    totals[key] = (totals[key] ?? 0) + (next?.[key] ?? 0) - (previous?.[key] ?? 0);
  }
  entry.categoryTotals = totals;
}

export function computeVoteTotal(breakdown: ScoreBreakdown): number {
  const values = Object.values(breakdown).filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v),
  );
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/**
 * Deterministic vote doc id: `{userId}_{matchupId}_{entryId}`.
 *
 * The matchup segment makes "one vote per voter, per entry, per matchup" the
 * natural uniqueness constraint — which matters once an entry can appear in
 * multiple matchups over a tournament's rounds.
 */
export function makeVoteDocId(userId: string, matchupId: string, entryId: string): string {
  return `${userId}_${matchupId}_${entryId}`;
}

export function docToScoreEntry(docId: string, data: Record<string, unknown>): ScoreEntry {
  return {
    id: docId,
    entryId: (data.entryId as string) ?? '',
    userId: (data.userId as string) ?? '',
    matchupId: (data.matchupId as string) ?? '',
    breakdown: (data.breakdown as ScoreBreakdown) ?? {},
    ...(data.notes ? { notes: data.notes as string } : {}),
  };
}
