import type { Contestant, ContestConfig, Entry } from '../../contexts/contest/contestTypes';
import { getMissingEntryQuip } from '../domain/entryLabels';

export interface EntrySummary {
  id: string;
  /** The contestant's chosen entry name when set; otherwise null. */
  name: string | null;
  /** Always populated — falls back to the teasing quip when name is missing. */
  displayName: string;
  creatorName: string;
  contestantId: string;
  buildStatus?: Entry['buildStatus'];
  imageUrl?: string;
}

export interface VoteTotals {
  entryId: string;
  categoryId: string;
  total: number;
  userHasVoted: boolean;
}

export function buildEntrySummary(entry: Entry, contestant: Contestant | null, config?: ContestConfig): EntrySummary {
  const trimmed = entry.name?.trim() || null;
  const creatorName = contestant?.displayName ?? 'Unknown';
  return {
    id: entry.id,
    name: trimmed,
    displayName: trimmed ?? getMissingEntryQuip(contestant?.displayName ?? null, config),
    creatorName,
    contestantId: entry.contestantId,
    ...(entry.buildStatus && { buildStatus: entry.buildStatus }),
  };
}

export function buildEntrySummaries(
  entries: Entry[],
  contestantsById: Map<string, Contestant>,
  config?: ContestConfig,
): EntrySummary[] {
  return entries.map((entry) => buildEntrySummary(entry, contestantsById.get(entry.contestantId) ?? null, config));
}
