/**
 * Firebase contestants provider.
 *
 * Contestants live as an inline array on the contest document. Behaves
 * identically to voters/entries — array CRUD via the shared array-entity
 * adapter.
 */

import type { Contestant, ContestantsProvider, ProviderResult } from '../../backend/types';
import { success, error, generateId, withDb } from '../../backend/providerUtils';
import { createArrayEntityOperations } from '../arrayEntityAdapter';
import { planTeamChange, teamFor } from '../../domain/buildTeams';
import type { FirestoreAdapter } from '../firestoreAdapter';

export function createFirebaseContestantsProvider(adapter: FirestoreAdapter): ContestantsProvider {
  const operations = createArrayEntityOperations<Contestant>({
    adapter,
    getArray: (contest) => (contest as unknown as { contestants?: Contestant[] }).contestants ?? [],
    setArray: (contestants) => ({ contestants } as Record<string, unknown>),
    entityName: 'Contestant',
    idPrefix: 'contestant',
  });

  return {
    setTeam(contestId, judgeId, teamId, name, host) {
      return withDb(adapter, () => adapter.mutateContest(contestId,
        contest => planTeamChange(contest, judgeId, teamId, name, host)));
    },
    register(contestId, userId, displayName, contact) {
      const newId = generateId('contestant');
      return withDb(adapter, () => adapter.mutateContest(contestId, (contest) => {
        const existing = contest.contestants.find((person) => person.userId === userId);
        if (!existing && teamFor(contest, userId)) throw new Error('You already belong to a team.');
        const contestant = { ...existing, id: existing?.id ?? newId, userId, displayName, ...(contact && { contact }) };
        const contestants = existing
          ? contest.contestants.map((person) => person.id === existing.id ? contestant : person)
          : [...contest.contestants, contestant];
        const voter = contest.voters.find((person) => person.id === userId);
        const competitor = { ...voter, id: userId, displayName, role: 'competitor' as const };
        const voters = voter
          ? contest.voters.map((person) => person.id === userId ? competitor : person)
          : [...contest.voters, competitor];
        return { updates: { contestants, voters }, value: contestant.id };
      }));
    },
    listByContest: operations.list,
    getById: operations.getById,
    create: operations.create,
    update: operations.update,
    delete(contestId, contestantId) {
      return withDb(adapter, () => adapter.mutateContest(contestId, (contest) => {
        const contestants = contest.contestants.filter(baker => baker.id !== contestantId);
        const voters = contest.voters.map(judge => {
          if (judge.teamId !== contestantId) return judge;
          const { teamId: _teamId, ...independent } = judge;
          return independent;
        });
        return { updates: { contestants, voters }, value: undefined };
      }));
    },

    async removeCascade(contestId, contestantId): Promise<ProviderResult<void>> {
      try {
        await adapter.removeContestantCascade(contestId, contestantId);
        return success(undefined);
      } catch (err) {
        return error(err instanceof Error ? err.message : String(err));
      }
    },
  };
}
