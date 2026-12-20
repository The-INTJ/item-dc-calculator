import { describe, expect, it, vi } from 'vitest';

import { UpdateCareSchema, UpdatePlantSchema } from './schemas';
import { editCareEvent } from './server/careEvents';
import { toPlant } from './server/plantDocument';
import { computePlantStats, MS_PER_DAY } from './stats';

vi.mock('server-only', () => ({}));

describe('care corrections', () => {
  it.each(['watered', 'watered_nutrition', 'fertilized', 'replanted'] as const)(
    'moves a %s entry without changing other fields', (type) => {
      const event = { id: '1', at: 123, type };
      expect(editCareEvent(event, { at: 99 })).toEqual({ ...event, at: 99 });
    },
  );

  it('preserves weights and recalculates after reordering', () => {
    const event = { id: 'a', at: 18 * MS_PER_DAY, type: 'watered' as const, weightBefore: '2kg' };
    const moved = editCareEvent(event, UpdateCareSchema.parse({ at: MS_PER_DAY }));
    expect(moved.weightBefore).toBe('2kg');
    const plant = toPlant('fern', { events: [{ ...event, id: 'b', at: 13 * MS_PER_DAY }, moved] });
    expect(computePlantStats(plant).averageWateringIntervalDays).toBe(12);
    expect(editCareEvent(moved, UpdateCareSchema.parse({ weightBefore: '' })).weightBefore)
      .toBeUndefined();
  });

  it('rejects invalid edits', () => {
    expect(UpdateCareSchema.safeParse({ at: Date.now() + 60000 }).success).toBe(false);
    expect(UpdatePlantSchema.safeParse({ wateringPreference: 'often' }).success).toBe(false);
    expect(() => editCareEvent({ id: 'n', at: 5, type: 'note' }, { at: 1 })).toThrow();
  });
});

it.each([
  ['more', 9, 'ok'], ['more', 10, 'due'], ['more', 16, 'overdue'],
  ['normal', 10, 'ok'], ['normal', 13, 'due'],
  ['less', 13, 'ok'], ['less', 14, 'due'], ['less', 19, 'due'], ['less', 22, 'overdue'],
] as const)('applies %s at day %i', (wateringPreference, days, status) => {
  const events = [1, 13].map((day) => ({ id: String(day), type: 'watered', at: day * MS_PER_DAY }));
  const plant = toPlant('fern', { ...UpdatePlantSchema.parse({ wateringPreference }), events });
  const stats = computePlantStats(plant, (13 + days) * MS_PER_DAY);
  expect(stats.averageWateringIntervalDays).toBe(12);
  expect(stats.wateringStatus).toBe(status);
});
