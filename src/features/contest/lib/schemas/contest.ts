import { z } from './registry';
import { ContestConfigSchema } from './config';
import { ContestRoundSchema } from './rounds';
import { ContestantSchema, VoterSchema } from './contestants';

// ── Contests ────────────────────────────────────────────────────────────────

export const ContestSchema = z
  .object({
    id: z.string().openapi({ example: 'contest-1' }),
    name: z.string().openapi({ example: 'Summer Mixoff 2024' }),
    slug: z.string().openapi({ example: 'summer-mixoff-2024' }),
    scoringMode: z.enum(['bracketed', 'simultaneous']).optional().openapi({
      description: 'Select at setup. Omitted on legacy bracketed contests.',
    }),
    judgingPhase: z.enum(['setup', 'open', 'closed']).optional().openapi({
      description: 'Simultaneous contests start in setup. Opening or closing changes every scorecard atomically.',
    }),
    outsideJudgesOnly: z.boolean().optional(),
    promptedAdvance: z.boolean().optional().openapi({
      description: 'Let the host advance Gingerbread or Mixology awards on all screens. Defaults to automatic.',
    }),
    awardStep: z.number().int().nonnegative().optional().openapi({
      description: 'Number of award prompts shown. Send the next step to advance, or zero to restart.',
    }),
    config: ContestConfigSchema.optional(),
    location: z.string().optional(),
    startTime: z.string().optional(),
    currentEntryId: z.string().optional(),
    defaultContest: z.boolean().optional(),
    rounds: z.array(ContestRoundSchema).optional(),
    contestants: z.array(ContestantSchema),
    voters: z.array(VoterSchema),
  })
  .openapi('Contest');

export const CreateContestBodySchema = ContestSchema.omit({
  id: true,
  judgingPhase: true,
  outsideJudgesOnly: true,
  awardStep: true,
  contestants: true,
  voters: true,
}).openapi('CreateContestBody');

export const UpdateContestBodySchema = ContestSchema.omit({ outsideJudgesOnly: true }).partial().openapi('UpdateContestBody');
