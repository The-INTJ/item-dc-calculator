/**
 * Pure analytics for plant care history. Everything here is deterministic given
 * a `now` timestamp, so it is safe to run on the server (export endpoint) and
 * the client (card UI) alike, and is exercised directly by `stats.test.ts`.
 */

import type {
  Plant,
  PlantEvent,
  PlantStats,
  WateringStatus,
  WateringTrend,
} from './types';

export const MS_PER_DAY = 86_400_000;

/** Fractional days from `earlier` to `later` (both epoch milliseconds). */
export function daysBetween(earlier: number, later: number): number {
  return (later - earlier) / MS_PER_DAY;
}

/** A plain watering and a legacy watering-with-nutrition both count as watering. */
export function isWateringEvent(event: PlantEvent): boolean {
  return event.type === 'watered' || event.type === 'watered_nutrition';
}

/** Fertilizer is now logged separately; legacy combined records still count. */
export function isNutritionEvent(event: PlantEvent): boolean {
  return event.type === 'fertilized' || event.type === 'watered_nutrition';
}

function byTimeAscending(a: PlantEvent, b: PlantEvent): number {
  return a.at - b.at;
}

function mean(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Gaps in days between each consecutive pair of ascending timestamps. */
function intervalDays(timestamps: number[]): number[] {
  const gaps: number[] = [];
  for (let i = 1; i < timestamps.length; i += 1) {
    gaps.push(daysBetween(timestamps[i - 1], timestamps[i]));
  }
  return gaps;
}

/**
 * Least-squares slope of `values` against their index. Used to express how the
 * watering interval is changing over time (its DY/DX).
 */
function regressionSlope(values: number[]): number | null {
  const n = values.length;
  if (n < 2) {
    return null;
  }
  const xMean = (n - 1) / 2;
  const yMean = mean(values) ?? 0;
  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i += 1) {
    numerator += (i - xMean) * (values[i] - yMean);
    denominator += (i - xMean) ** 2;
  }
  if (denominator === 0) {
    return null;
  }
  return numerator / denominator;
}

function deriveTrend(
  slope: number | null,
  averageInterval: number | null,
): WateringTrend {
  if (slope === null || averageInterval === null || averageInterval <= 0) {
    return 'unknown';
  }
  // Treat slow drift (under 8% of the typical interval per cycle) as steady.
  const relative = slope / averageInterval;
  if (Math.abs(relative) < 0.08) {
    return 'steady';
  }
  return slope > 0 ? 'slowing' : 'accelerating';
}

export function reminderDays(average: number, preference: Plant['wateringPreference']) {
  if (!preference || preference === 'normal') return average;
  const target = average * (preference === 'more' ? 0.85 : 1.15);
  return average >= 7 ? Math.round(target) : target;
}

function deriveStatus(
  preference: Plant['wateringPreference'],
  daysSinceWatered: number | null,
  averageInterval: number | null,
): WateringStatus {
  if (daysSinceWatered === null || averageInterval === null || averageInterval <= 0) {
    return 'unknown';
  }
  const due = reminderDays(averageInterval, preference);
  const adjusted = preference === 'more' || preference === 'less';
  if (adjusted ? daysSinceWatered < due : daysSinceWatered <= due) {
    return 'ok';
  }
  if (daysSinceWatered <= due * 1.5) {
    return 'due';
  }
  return 'overdue';
}

/** Derive every metric in {@link PlantStats} from a plant's raw event history. */
export function computePlantStats(plant: Plant, now: number = Date.now()): PlantStats {
  const events = [...(plant.events ?? [])].sort(byTimeAscending);

  const wateringEvents = events.filter(isWateringEvent);
  const nutritionEvents = events.filter(isNutritionEvent);
  const replantEvents = events.filter((event) => event.type === 'replanted');
  const noteEvents = events.filter((event) => event.type === 'note');
  const vibeEvents = events.filter((event) => event.type === 'vibe_check');

  const lastAt = (list: PlantEvent[]): number | null =>
    list.length > 0 ? list[list.length - 1].at : null;

  const lastWateredAt = lastAt(wateringEvents);
  const lastNutritionAt = lastAt(nutritionEvents);
  const lastReplantedAt = lastAt(replantEvents);
  const lastNoteAt = lastAt(noteEvents);
  const lastVibe = vibeEvents.length > 0 ? vibeEvents[vibeEvents.length - 1] : null;
  const lastVibeAt = lastVibe?.at ?? null;

  const wateringIntervals = intervalDays(wateringEvents.map((event) => event.at));
  const nutritionIntervals = intervalDays(nutritionEvents.map((event) => event.at));

  const averageWateringIntervalDays = mean(wateringIntervals);
  const lastWateringIntervalDays =
    wateringIntervals.length > 0
      ? wateringIntervals[wateringIntervals.length - 1]
      : null;

  // Three intervals (four waterings) is the floor for a meaningful trend line.
  const slope = wateringIntervals.length >= 3 ? regressionSlope(wateringIntervals) : null;

  const sinceDays = (at: number | null): number | null =>
    at === null ? null : Math.max(0, daysBetween(at, now));

  const daysSinceWatered = sinceDays(lastWateredAt);

  return {
    totalWaterings: wateringEvents.length,
    totalNutritions: nutritionEvents.length,
    totalReplants: replantEvents.length,
    totalNotes: noteEvents.length,
    totalVibeChecks: vibeEvents.length,
    totalEvents: events.length,

    lastWateredAt,
    lastNutritionAt,
    lastReplantedAt,
    lastNoteAt,
    lastVibeAt,
    lastVibeRating: typeof lastVibe?.rating === 'number' ? lastVibe.rating : null,
    firstEventAt: events.length > 0 ? events[0].at : null,

    daysSinceWatered,
    daysSinceNutrition: sinceDays(lastNutritionAt),
    daysSinceReplanted: sinceDays(lastReplantedAt),
    daysSinceNote: sinceDays(lastNoteAt),
    daysSinceVibe: sinceDays(lastVibeAt),

    averageWateringIntervalDays,
    lastWateringIntervalDays,
    averageNutritionIntervalDays: mean(nutritionIntervals),

    wateringIntervalSlopeDaysPerCycle: slope,
    wateringTrend: deriveTrend(slope, averageWateringIntervalDays),

    wateringStatus: deriveStatus(plant.wateringPreference, daysSinceWatered, averageWateringIntervalDays),
  };
}

const URGENCY_RANK: Record<WateringStatus, number> = {
  overdue: 0,
  due: 1,
  ok: 2,
  unknown: 3,
};

/** Lower rank = more urgent. Useful for sorting plants that need attention. */
export function urgencyRank(status: WateringStatus): number {
  return URGENCY_RANK[status];
}
