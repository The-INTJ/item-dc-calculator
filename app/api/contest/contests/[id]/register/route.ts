import { jsonError, jsonSuccess, parseBody } from '../../../_lib/http';
import { getContestByParam } from '@/contest/lib/backend/serverProvider';
import { requireAuth } from '../../../_lib/requireAuth';
import { RegisterContestantBodySchema } from '@/contest/lib/schemas';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteParams) {
  const auth = await requireAuth(request);
  if (auth.response) {
    return auth.response;
  }

  const { id } = await params;
  const { provider, contest, error } = await getContestByParam(id);
  if (!contest) {
    return jsonError(error ?? 'Contest not found', 404);
  }

  const body = await parseBody(request, RegisterContestantBodySchema);
  if (!body.ok) {
    return body.response;
  }

  const userId = auth.user.uid;
  const displayName = body.data.displayName?.trim() || auth.user.displayName || 'Guest';
  const contact = body.data.contact?.trim();

  const registration = await provider.contestants.register(contest.id, userId, displayName, contact);
  if (!registration.success) {
    const message = registration.error?.replace(/^Error: /, '') ?? 'Failed to register contestant';
    return jsonError(message, /Registration is closed|already belong/.test(message) ? 409 : 500);
  }

  return jsonSuccess({ registered: true, contestantId: registration.data });
}
