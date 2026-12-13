import { FieldValue, type DocumentReference, type Transaction, type Firestore as AdminFirestore } from 'firebase-admin/firestore';
import type { Contest } from '../../../contexts/contest/contestTypes';
import { normalizeContest } from '../../domain/normalizeContest';
import { CONTESTS_COLLECTION, MATCHUPS_SUBCOLLECTION, VOTES_SUBCOLLECTION } from '../collection-names';
import { applyVoteChange, makeVoteDocId } from '../scoreHelpers';
import { adjustMatchupEntryTally } from './matchup-entry-tally';
import { planScorecardWrites } from '../../domain/simultaneousJudging';
import type { FirestoreAdapter } from '../firestoreAdapter';

type ContestMethods = Pick<
  FirestoreAdapter,
  'getContest' | 'getContestBySlug' | 'getDefaultContest' | 'listContests' | 'createContest' | 'updateContest' | 'mutateContest' | 'deleteContest'
>;

function writeContestChanges(tx: Transaction, ref: DocumentReference, contest: Contest, updates: Partial<Contest>) {
  const cards = ref.collection(MATCHUPS_SUBCOLLECTION);
  for (const write of planScorecardWrites(contest, updates)) {
    if (write.kind === 'add') tx.create(cards.doc(write.card.id), write.card);
    if (write.kind === 'phase') tx.update(cards.doc(write.id), { phase: write.phase });
    if (write.kind === 'remove') tx.delete(cards.doc(write.id));
  }
  tx.update(ref, { ...updates, updatedAt: FieldValue.serverTimestamp() });
}

export function contestMethods(
  getDb: () => AdminFirestore | null,
  requireDb: () => AdminFirestore,
): ContestMethods {
  return {
    async getContest(contestId): Promise<Contest | null> {
      const db = getDb();
      if (!db) return null;

      const snap = await db.collection(CONTESTS_COLLECTION).doc(contestId).get();
      if (!snap.exists) return null;

      return normalizeContest(snap.id, snap.data() as Record<string, unknown>);
    },

    async getContestBySlug(slug): Promise<Contest | null> {
      const db = getDb();
      if (!db) return null;

      const snapshot = await db.collection(CONTESTS_COLLECTION).where('slug', '==', slug).limit(1).get();
      if (snapshot.empty) return null;

      const docSnap = snapshot.docs[0];
      return normalizeContest(docSnap.id, docSnap.data() as Record<string, unknown>);
    },

    async getDefaultContest(): Promise<Contest | null> {
      const db = getDb();
      if (!db) return null;

      const snapshot = await db.collection(CONTESTS_COLLECTION).where('defaultContest', '==', true).limit(1).get();
      if (snapshot.empty) return null;

      const docSnap = snapshot.docs[0];
      return normalizeContest(docSnap.id, docSnap.data() as Record<string, unknown>);
    },

    async listContests(): Promise<Contest[]> {
      const db = getDb();
      if (!db) return [];

      const snapshot = await db.collection(CONTESTS_COLLECTION).get();
      return snapshot.docs.map((docSnap) => normalizeContest(docSnap.id, docSnap.data() as Record<string, unknown>));
    },

    async createContest(id, data): Promise<void> {
      const db = requireDb();
      await db.collection(CONTESTS_COLLECTION).doc(id).set({
        ...data,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    },

    async updateContest(contestId, updates): Promise<void> {
      const db = requireDb();
      await db.collection(CONTESTS_COLLECTION).doc(contestId).update({
        ...updates,
        updatedAt: FieldValue.serverTimestamp(),
      });
    },

    async deleteContest(contestId): Promise<void> {
      const db = requireDb();
      await db.collection(CONTESTS_COLLECTION).doc(contestId).delete();
    },

    async mutateContest(contestId, change) {
      const db = requireDb();
      const ref = db.collection(CONTESTS_COLLECTION).doc(contestId);
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) throw new Error('Contest not found');
        const contest = normalizeContest(snap.id, snap.data()!);
        const { updates, value, withdrawVote } = change(contest);
        if (withdrawVote) {
          const { userId, matchupId, entryId } = withdrawVote;
          const id = makeVoteDocId(userId, matchupId, entryId);
          const voteRef = ref.collection(VOTES_SUBCOLLECTION).doc(id);
          const previous = (await tx.get(voteRef)).data();
          if (previous) {
            await adjustMatchupEntryTally(tx, ref, { matchupId, entryId },
              entry => applyVoteChange(entry, previous.breakdown));
            tx.delete(voteRef);
          }
        }
        if (updates) writeContestChanges(tx, ref, contest, updates);
        return value;
      });
    },
  };
}
