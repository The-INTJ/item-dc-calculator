import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
  serverTimestamp,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { Matchup } from '../../../contexts/contest/contestTypes';
import { CONTESTS_COLLECTION, MATCHUPS_SUBCOLLECTION } from '../collection-names';
import { editMatchupEntry, normalizeMatchupDoc } from '../matchup-doc';
import type { FirestoreAdapter } from './adapter-contract';
import { prepareNewMatchup } from './matchup-entries';

export type MatchupWriteMethods = Pick<
  FirestoreAdapter,
  | 'createMatchup'
  | 'updateMatchup'
  | 'deleteMatchup'
  | 'batchCreateMatchups'
  | 'setMatchupEntryName'
>;

export function matchupWriteMethods(requireDb: () => Firestore): MatchupWriteMethods {
  return {
    async createMatchup(contestId, input): Promise<Matchup> {
      const db = requireDb();
      const { id, entries, rest } = prepareNewMatchup(input);

      const ref = doc(db, CONTESTS_COLLECTION, contestId, MATCHUPS_SUBCOLLECTION, id);
      await setDoc(ref, {
        ...rest,
        entries,
        contestId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return { ...rest, entries, id, contestId } as Matchup;
    },

    async updateMatchup(contestId, matchupId, updates): Promise<Matchup> {
      const db = requireDb();
      const ref = doc(db, CONTESTS_COLLECTION, contestId, MATCHUPS_SUBCOLLECTION, matchupId);

      const { id: _ignoredId, contestId: _ignoredContestId, ...rest } = updates;
      void _ignoredId;
      void _ignoredContestId;

      await updateDoc(ref, { ...rest, updatedAt: serverTimestamp() });
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Matchup not found');
      return normalizeMatchupDoc(contestId, snap.id, snap.data());
    },

    async deleteMatchup(contestId, matchupId): Promise<void> {
      const db = requireDb();
      await deleteDoc(doc(db, CONTESTS_COLLECTION, contestId, MATCHUPS_SUBCOLLECTION, matchupId));
    },

    async batchCreateMatchups(contestId, inputs): Promise<Matchup[]> {
      const db = requireDb();
      const batch = writeBatch(db);
      const created: Matchup[] = [];

      for (const input of inputs) {
        const { id, entries, rest } = prepareNewMatchup(input);
        const ref = doc(db, CONTESTS_COLLECTION, contestId, MATCHUPS_SUBCOLLECTION, id);
        batch.set(ref, {
          ...rest,
          entries,
          contestId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        created.push({ ...rest, entries, id, contestId } as Matchup);
      }

      await batch.commit();
      return created;
    },

    async setMatchupEntryName(contestId, matchupId, entryId, payload): Promise<Matchup> {
      const db = requireDb();
      const ref = doc(db, CONTESTS_COLLECTION, contestId, MATCHUPS_SUBCOLLECTION, matchupId);

      return runTransaction(db, async (transaction) => {
        const snap = await transaction.get(ref);
        if (!snap.exists()) throw new Error('Matchup not found');
        const matchup = normalizeMatchupDoc(contestId, matchupId, snap.data());
        const updated = editMatchupEntry(matchup, entryId, payload);
        transaction.update(ref, { entries: updated.entries, updatedAt: serverTimestamp() });
        return updated;
      });
    },
  };
}
