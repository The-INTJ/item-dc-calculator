import type { Contestant, ContestConfig, Entry } from '../../contexts/contest/contestTypes';
import { getEntryLabel } from './contestLabels';

export function unnamedTableEntry(name: string, config?: ContestConfig) {
  return `${name}’s ${getEntryLabel(config).toLowerCase()}`;
}

/**
 * Teasing placeholder shown wherever an entry's name is missing during voting
 * (e.g., the contestant hasn't named their drink yet but the matchup is live).
 * Embedding the contestant's display name nudges them — and the audience —
 * without blocking the round from starting.
 */
export function getMissingEntryQuip(contestantName: string | null, config?: ContestConfig): string {
  if (config?.theme) {
    const label = (config.entryLabel || (config.theme === 'gingerbread' ? 'Build' : 'Drink')).toLowerCase();
    return contestantName ? `${contestantName}’s ${label}` : `Unnamed ${label}`;
  }
  const name = contestantName?.trim() || 'This contestant';
  return `${name} must not be creative — there's no drink name yet!`;
}

/**
 * Resolve the user-facing name for an entry. Returns the contestant's drink
 * name when set, otherwise the teasing quip embedding the contestant's name.
 * Returns null only when the entry slot itself is empty (TBD).
 */
export function getEntryDisplayName(
  entry: Entry | null | undefined,
  contestant: Contestant | null | undefined,
  config?: ContestConfig,
): string | null {
  const drink = entry?.name?.trim();
  if (drink) return drink;
  if (!entry) return null;
  return getMissingEntryQuip(contestant?.displayName ?? null, config);
}
