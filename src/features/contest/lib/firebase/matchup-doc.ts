/**
 * Maps a raw Firestore matchup document to the app-level Matchup shape.
 * Shared by the client-SDK adapter (firestoreAdapter/) and the Admin-SDK
 * adapter (firestoreAdminAdapter/).
 */

import type { Entry, Matchup } from '../../contexts/contest/contestTypes';
import type { SetMatchupEntryNameBody } from '../schemas';

export function normalizeMatchupDoc(contestId: string, id: string, data: Record<string, unknown>): Matchup {
  const { createdAt: _c, updatedAt: _u, ...rest } = data;
  return {
    ...rest,
    id,
    contestId,
    entries: ((rest.entries as Entry[] | undefined) ?? []) as Entry[],
  } as Matchup;
}

/** Merge only edited fields into the latest transaction snapshot, including on retries. */
export function editMatchupEntry(matchup: Matchup, entryId: string, payload: SetMatchupEntryNameBody): Matchup {
  const table = matchup.roundId === 'table' && matchup.id.startsWith('table-');
  if (matchup.phase === 'scored' && (table || payload.buildStatus !== undefined)) {
    throw new Error('Judging is closed.');
  }

  const entries = [...matchup.entries];
  const index = entries.findIndex((entry) => entry.id === entryId);
  if (index === -1) throw new Error('Entry not found on matchup');
  const entry = { ...entries[index] };
  if ('name' in payload) {
    entry.name = payload.name;
    if (payload.description !== undefined) entry.description = payload.description;
  }
  if (payload.buildStatus !== undefined) entry.buildStatus = payload.buildStatus;
  entries[index] = entry;
  return { ...matchup, entries };
}
