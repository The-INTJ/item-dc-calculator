import { z } from './registry';

// ── Entries ─────────────────────────────────────────────────────────────────

const BuildStatusSchema = z.enum(['in-progress', 'done']).openapi({
  description: 'Baker-reported progress. Unmarked builds are in progress. Either status permits judging.',
});
export type BuildStatus = z.infer<typeof BuildStatusSchema>;

export const EntrySchema = z
  .object({
    id: z.string().openapi({ example: 'entry-1' }),
    contestantId: z.string().openapi({ example: 'contestant-1' }),
    matchupId: z.string().openapi({ example: 'matchup-1' }),
    name: z.string().openapi({
      description: 'Per-game name (e.g. drink name); empty string until contestant submits.',
      example: 'Summer Sunset',
    }),
    description: z.string().optional().openapi({ example: 'Citrus + lavender' }),
    buildStatus: BuildStatusSchema.optional(),
    slug: z.string().optional().openapi({ example: 'summer-sunset' }),
    sumScore: z.number().optional().openapi({
      description: 'Aggregate: sum of all vote totals for this matchup entry',
      example: 42.5,
    }),
    voteCount: z.number().int().optional().openapi({
      description: 'Aggregate: number of distinct voters for this matchup entry',
      example: 5,
    }),
    categoryTotals: z.record(z.string(), z.number()).optional().openapi({
      description: 'Sum of awarded points by category ID, across the same ballots as voteCount.',
    }),
  })
  .openapi('Entry', {
    description: 'A per-matchup entry submitted by a contestant for one specific game.',
  });

export const SetMatchupEntryNameBodySchema = z
  .union([
    z.object({
      name: z.string().min(1).max(80).openapi({ example: 'Summer Sunset' }),
      description: z.string().max(280).optional(),
      buildStatus: BuildStatusSchema.optional(),
    }).strict(),
    z.object({ buildStatus: BuildStatusSchema }).strict(),
  ])
  .openapi('SetMatchupEntryNameBody', {
    description: 'Edit an entry or change only the progress of a gingerbread build.',
  });
