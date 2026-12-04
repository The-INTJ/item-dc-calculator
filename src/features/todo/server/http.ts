import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { getCurrentUserFromRequest } from '@/contest/lib/server/serverAuth';
import { isPlantTrackerEmailAllowed } from '@/plants/lib/access';

const agentDigest = Buffer.from('7c030039b1a1667b33fec986ff2c36a845524a07fab39fdb7af26af4f4551f70', 'hex');
const headers = { 'Cache-Control': 'private, no-store' };

export class TodoError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function authorize(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) throw new TodoError(401, 'Sign in or supply the To Do agent token.');
  if (token.startsWith('todo_')) {
    const digest = createHash('sha256').update(token).digest();
    if (timingSafeEqual(digest, agentDigest)) return;
    throw new TodoError(401, 'Invalid To Do agent token.');
  }
  const user = await getCurrentUserFromRequest(request);
  if (!user) throw new TodoError(401, 'Sign in again to use To Do.');
  if (!isPlantTrackerEmailAllowed(user.email)) throw new TodoError(403, 'This list belongs to Drew.');
}

export async function handle(request: Request, work: () => Promise<unknown>, status = 200) {
  try {
    await authorize(request);
    const result = await work();
    if (result instanceof Response) return result;
    return status === 204 ? new Response(null, { status, headers }) : Response.json(result, { status, headers });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      return Response.json({ message: [issue.path.join('.'), issue.message].filter(Boolean).join(': ') }, { status: 400, headers });
    }
    if (error instanceof TodoError) return Response.json({ message: error.message }, { status: error.status, headers });
    console.error('[To Do]', error);
    return Response.json({ message: 'To Do storage is unavailable.' }, { status: 503, headers });
  }
}

export async function jsonBody(request: Request) {
  try { return await request.json(); }
  catch { throw new TodoError(400, 'Expected a JSON body.'); }
}

export type ItemContext = { params: Promise<{ id: string }> };
export async function itemId(context: ItemContext) {
  return z.uuid().parse((await context.params).id);
}

export function expectedVersion(request: Request) {
  const value = request.headers.get('if-match');
  if (value === null) return undefined;
  if (!/^"[1-9]\d*"$/.test(value)) throw new TodoError(400, 'If-Match must be a quoted version number.');
  return Number(value.slice(1, -1));
}
