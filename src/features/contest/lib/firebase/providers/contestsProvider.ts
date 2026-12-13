/**
 * Firebase contests provider.
 *
 * Handles CRUD operations for contest documents in Firestore.
 */

import type { ContestsProvider, Contest, ProviderResult } from '../../backend/types';
import { generateId, withDb } from '../../backend/providerUtils';
import { withAwardProgress } from '../../domain/awardProgress';
import { usesBuildTeams } from '../../domain/buildTeams';
import type { FirestoreAdapter } from '../firestoreAdapter';

/**
 * Creates the Firebase contests provider.
 */
export function createFirebaseContestsProvider(adapter: FirestoreAdapter): ContestsProvider {
  return {
    getById(id) {
      return withDb(adapter, () => adapter.getContest(id));
    },
    list(): Promise<ProviderResult<Contest[]>> {
      return withDb(adapter, () => adapter.listContests());
    },

    getBySlug(slug: string): Promise<ProviderResult<Contest | null>> {
      return withDb(adapter, () => adapter.getContestBySlug(slug));
    },

    getDefault(): Promise<ProviderResult<Contest | null>> {
      return withDb(adapter, () => adapter.getDefaultContest());
    },

    create(input): Promise<ProviderResult<Contest>> {
      return withDb(adapter, async () => {
        const id = generateId('contest');
        const newContest: Contest = {
          id,
          name: input.name,
          slug: input.slug,
          scoringMode: input.scoringMode ?? 'bracketed',
          ...(input.scoringMode === 'simultaneous' && { judgingPhase: 'setup' }),
          ...(input.promptedAdvance && input.config?.theme === 'gingerbread' && { promptedAdvance: true, awardStep: 0 }),
          ...(input.config && { config: input.config }),
          contestants: [],
          voters: [],
        };

        await adapter.createContest(id, newContest);
        return newContest;
      });
    },

    update(id, updates): Promise<ProviderResult<Contest>> {
      return withDb(adapter, () => adapter.mutateContest(id, (contest) => {
        if (usesBuildTeams(contest) && (updates.voters || updates.contestants)) {
          throw new Error('Use registration or team changes to update the roster.');
        }
        // Carry the setup rubric into the first round or the open judging table.
        const starting = updates.judgingPhase === 'open' || updates.rounds?.length;
        const inSetup = !contest.rounds?.length && (contest.judgingPhase ?? 'setup') === 'setup';
        const patch = withAwardProgress(contest, updates);
        const changes = starting && inSetup && contest.config?.theme === 'gingerbread'
          ? { config: contest.config, ...patch, ...(updates.judgingPhase === 'open' && { outsideJudgesOnly: true }) } : patch;
        return { updates: changes, value: { ...contest, ...changes } };
      }));
    },

    delete(id): Promise<ProviderResult<void>> {
      return withDb(adapter, () => adapter.deleteContest(id));
    },

    setDefault(id): Promise<ProviderResult<Contest>> {
      return withDb(adapter, async () => {
        // Unset all current defaults
        const allContests = await adapter.listContests();
        for (const contest of allContests) {
          if (contest.defaultContest) {
            await adapter.updateContest(contest.id, { defaultContest: false });
          }
        }

        // Set the new default
        await adapter.updateContest(id, { defaultContest: true });
        const updated = await adapter.getContest(id);
        return updated!;
      });
    },
  };
}
