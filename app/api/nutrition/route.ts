import { eastern } from '@/features/nutrition/calendar';
import { handle } from '@/features/nutrition/server/http';
import { commit, snapshot, revision } from '@/features/nutrition/server/store';
import { validate } from '@/features/nutrition/server/validation';

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  return handle(request, async now => params.has('revision') ? revision(now) : snapshot(params, now));
}

export function POST(request: Request) {
  return handle(request, async now => commit(validate(await request.json(), eastern(now).today), now));
}
