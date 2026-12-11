import { z } from './registry';
import { MatchupPhaseSchema } from './enums';
import { EntrySchema } from './entries';

// ── Matchups ────────────────────────────────────────────────────────────────

export const MatchupSchema = z
  .object({
    id: z.string().openapi({ example: 'matchup-1' }),
    contestId: z.string().openapi({ example: 'contest-1' }),
    roundId: z.string().openapi({ example: 'round-1' }),
    slotIndex: z.number().int().openapi({ example: 0 }),
    entries: z.array(EntrySchema).openapi({
      description: 'Inline entries. A bracket has opponents or one bye. A simultaneous scorecard holds one entry.',
    }),
    phase: MatchupPhaseSchema,
    winnerEntryId: z.string().nullable().optional(),
    advancesToMatchupId: z.string().nullable().optional(),
    advancesToSlot: z.number().int().nullable().optional(),
  })
  .openapi('Matchup', { description: 'A bracket matchup or a single-entry scorecard at a simultaneous judging table.' });

export const CreateMatchupBodySchema = z
  .object({
    roundId: z.string(),
    slotIndex: z.number().int(),
    contestantIds: z.array(z.string()).min(1).max(2),
    phase: MatchupPhaseSchema.optional(),
    winnerEntryId: z.string().nullable().optional(),
  })
  .openapi('CreateMatchupBody');

export const UpdateMatchupBodySchema = MatchupSchema.partial()
  .omit({ id: true, contestId: true })
  .openapi('UpdateMatchupBody');
