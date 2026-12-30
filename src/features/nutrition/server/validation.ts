import { z } from 'zod';
import { keys, sources } from '../content';
import type { Mutation } from '../types';

export const dateSchema = z.iso.date().min(10).refine(d => d >= '1900-01-01');
const amount = z.number().min(0).max(10_000_000);
const key = z.enum(keys);
const source = z.enum(sources);
const note = z.string().max(1000).optional();
const energy = z.strictObject({
  workout: amount.optional(), resting: amount.optional(), active: amount.optional(), total: amount.optional(),
  source: z.enum(['manual', 'estimate', 'health']), note,
}).refine(e => e.total === undefined
  ? e.resting !== undefined || e.active !== undefined || e.workout !== undefined
  : e.resting === undefined && e.active === undefined,
'Supply a total or resting and/or active amounts.');
const goal = z.strictObject({
  mode: z.enum(['cut', 'maintain', 'bulk']),
  maintenanceBand: z.number().int().min(0).max(10000),
  targets: z.strictObject({ cut: amount.positive(), bulk: amount.positive() }),
});
const settings = goal.partial().extend({
  bulk: z.boolean().optional(),
  resting: amount.positive(), active: amount,
  weeklyGoal: z.number().int().min(0).max(100000),
  goals: z.partialRecord(key, amount.positive()),
}).refine(s => s.mode !== undefined || s.bulk !== undefined, 'Choose Cut, Maintain or Bulk.');
const id = z.uuid();
const meal = z.strictObject({
  id, name: z.string().trim().min(1).max(180),
  time: z.iso.time({ precision: -1 }),
  values: z.partialRecord(key, amount).and(z.object({ calories: amount })),
  source, note, provenance: z.partialRecord(key, source).optional(),
});

export function mutationSchema(today: string) {
  const date = dateSchema.refine(d => d <= today, 'Use today or a previous Eastern date.');
  const change = z.discriminatedUnion('op', [
    z.strictObject({ op: z.literal('add'), date, meal }),
    z.strictObject({ op: z.literal('edit'), date, previousDate: date, meal }),
    z.strictObject({ op: z.literal('delete'), date, id }),
    z.strictObject({
      op: z.literal('day'), date, energy: energy.nullable().optional(), cheatDay: z.boolean().optional(),
      status: z.enum(['partial', 'auto', 'complete']).optional(), weightLb: amount.positive().nullable().optional(),
    }).refine(c => c.status !== undefined || c.energy !== undefined || c.weightLb !== undefined ||
      c.cheatDay !== undefined, 'No day changes.'),
    z.strictObject({ op: z.literal('settings'), settings }),
    z.strictObject({ op: z.literal('goal'), from: date, goal }),
    z.strictObject({
      op: z.literal('balance'), action: z.enum(['set', 'adjust', 'reset', 'undo']),
      amount: z.number().int().min(-10_000_000).max(10_000_000).optional(),
    }).refine(c => ['set', 'adjust'].includes(c.action) === (c.amount !== undefined), 'Set and adjust require an amount.'),
  ]);
  return z.strictObject({
    requestId: id, version: z.number().int().nonnegative(), changes: z.array(change).min(1).max(100),
  });
}

export function validate(input: unknown, today: string): Mutation {
  return mutationSchema(today).parse(input);
}
