/**
 * Generic adapter for array-backed entities stored within contest documents.
 *
 * Entries and Voters are stored as arrays within the contest document.
 * This adapter provides reusable CRUD operations for any such entity type.
 */

import type { Contest, ProviderResult } from '../backend/types';
import { generateId, success, error, withDb } from '../backend/providerUtils';
import type { FirestoreAdapter } from './firestoreAdapter';

/**
 * Configuration for creating an array entity provider.
 */
export interface ArrayEntityConfig<T extends { id: string }> {
  /** The Firestore adapter instance. */
  adapter: FirestoreAdapter;

  /** Extracts the entity array from a contest. */
  getArray: (contest: Contest) => T[];

  /** Returns partial contest updates with the new entity array. */
  setArray: (items: T[]) => Partial<Contest>;

  /** Human-readable entity name for error messages. */
  entityName: string;

  /** ID prefix for new entities (e.g., 'entry', 'voter'). */
  idPrefix: string;
}

/**
 * Standard CRUD operations for array-backed entities.
 */
export interface ArrayEntityOperations<T extends { id: string }> {
  list(contestId: string): Promise<ProviderResult<T[]>>;
  getById(contestId: string, entityId: string): Promise<ProviderResult<T | null>>;
  create(contestId: string, input: Omit<T, 'id'> & { id?: string }): Promise<ProviderResult<T>>;
  update(contestId: string, entityId: string, updates: Partial<T>): Promise<ProviderResult<T>>;
  delete(contestId: string, entityId: string): Promise<ProviderResult<void>>;
}

/**
 * Creates CRUD operations for an array-backed entity type.
 */
export function createArrayEntityOperations<T extends { id: string }>(
  config: ArrayEntityConfig<T>
): ArrayEntityOperations<T> {
  const { adapter, getArray, setArray, entityName, idPrefix } = config;

  return {
    async list(contestId: string): Promise<ProviderResult<T[]>> {
      const contest = await adapter.getContest(contestId);
      if (!contest) return error('Contest not found');
      return success(getArray(contest));
    },

    async getById(contestId: string, entityId: string): Promise<ProviderResult<T | null>> {
      const contest = await adapter.getContest(contestId);
      if (!contest) return error('Contest not found');
      const item = getArray(contest).find((e) => e.id === entityId);
      return success(item ?? null);
    },

    async create(contestId: string, input: Omit<T, 'id'> & { id?: string }): Promise<ProviderResult<T>> {
      const newItem = { ...input, id: input.id ?? generateId(idPrefix) } as T;
      return withDb(adapter, () => adapter.mutateContest(contestId, (contest) => {
        const items = getArray(contest);
        const existing = items.find((item) => item.id === newItem.id);
        if (existing) return { value: existing };
        return { updates: setArray([...items, newItem]), value: newItem };
      }));
    },

    async update(contestId: string, entityId: string, updates: Partial<T>): Promise<ProviderResult<T>> {
      return withDb(adapter, () => adapter.mutateContest(contestId, (contest) => {
        const items = [...getArray(contest)];
        const index = items.findIndex((item) => item.id === entityId);
        if (index === -1) throw new Error(`${entityName} not found`);
        const updated = { ...items[index], ...updates };
        items[index] = updated;
        return { updates: setArray(items), value: updated };
      }));
    },

    async delete(contestId: string, entityId: string): Promise<ProviderResult<void>> {
      return withDb(adapter, () => adapter.mutateContest(contestId, (contest) => ({
        updates: setArray(getArray(contest).filter((item) => item.id !== entityId)),
        value: undefined,
      })));
    },
  };
}
