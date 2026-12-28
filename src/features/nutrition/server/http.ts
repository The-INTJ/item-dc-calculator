import 'server-only';
import { z } from 'zod';
import { Conflict } from '../ledger';
import { authorized } from './authorize';

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function handle(request: Request, action: (now: Date) => Promise<unknown>) {
  try {
    if (!await authorized(request)) return json({ message: 'Owner sign-in required.' }, 401);
    return json(await action(new Date()));
  } catch (error) {
    if (error instanceof Conflict) return json({ message: error.message }, 409);
    if (error instanceof SyntaxError) return json({ message: 'Invalid JSON.' }, 400);
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      return json({ message: [issue.path.join('.'), issue.message].filter(Boolean).join(' · ') }, 400);
    }
    return json({ message: 'Nutrition storage is unavailable. Please retry.' }, 503);
  }
}
