import { z } from 'zod';
import { nutrients } from '@/features/nutrition/content';
import { mutationSchema } from '@/features/nutrition/server/validation';

export const dynamic = 'force-static';

function responses(description: string) {
  return {
    200: { description, content: { 'application/json': { schema: { type: 'object' } } } },
    400: { description: 'Malformed input. Correct the invalid field.' },
    401: { description: 'Owner authentication required.' },
    409: { description: 'Read the latest diary and reconcile conflicts before retrying.' },
    503: { description: 'Unavailable. Retry with the same request ID and identical payload.' },
  };
}

export function GET() {
  const schema = z.toJSONSchema(mutationSchema('9999-12-31'), { target: 'openapi-3.0' });
  return Response.json({
    openapi: '3.0.3',
    info: { title: 'Nutrition diary', version: '1.2.0',
      description: 'Use Eastern dates through today and HH:mm local times. Nutrient keys map to [name, unit, group] in x-nutrients. Omit unknown amounts.' },
    'x-nutrients': nutrients,
    security: [{ owner: [] }],
    components: { securitySchemes: { owner: { type: 'http', scheme: 'bearer' } } },
    paths: {
      '/api/nutrition/check-in': {
        get: { operationId: 'nutritionCheckIn', summary: 'Read this first for date, version, settings, totals, and recent meals.',
          responses: responses('Current mode, food, activity credit, netTarget, netMinusTarget, balanceAtFullBurn, closed balance, week, lifetime and recent days. Current and recent days include the cheatDay flag.') },
      },
      '/api/nutrition': {
        get: {
          operationId: 'readNutrition',
          summary: 'Read an inclusive date range. Default is the last 30 days. Repeat with from=nextFrom for additional pages.',
          parameters: ['from', 'to'].map(name => ({ name, in: 'query', schema: { type: 'string', format: 'date' } })),
          responses: responses('Diary snapshot including daily entries, energy, version, settings, dated plans if present and lifetime totals.'),
        },
        post: {
          operationId: 'updateNutrition',
          summary: 'Atomically apply changes with a fresh request UUID and the current version.',
          description: 'Edit replaces a meal by ID and previousDate. Day accepts cheatDay (true to mark, false to clear, omit to preserve). Marked days still count toward balance and recovery. Day energy replaces readings. Supply total or resting/active, never both. Workout is part of active. Settings replace the profile starting today. Supply mode and targets, or legacy bulk and goals.calories. Goal changes only the calorie plan from the given date through the day before the next plan. Amount is signed and required only for set and adjust. Reset and set start today.',
          requestBody: { required: true, content: { 'application/json': { schema } } },
          responses: responses('Committed version and repeated flag.'),
        },
      },
    },
  });
}
