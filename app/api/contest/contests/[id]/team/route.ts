import { jsonError, jsonSuccess, parseBody } from '../../../_lib/http';
import { getContestByParam } from '@/contest/lib/backend/serverProvider';
import { requireAuth } from '../../../_lib/requireAuth';
import { SetTeamBodySchema } from '@/contest/lib/schemas';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(request);
  if (auth.response) return auth.response;
  const body = await parseBody(request, SetTeamBodySchema);
  if (!body.ok) return body.response;
  const { judgeId, teamId, displayName } = body.data;
  const host = judgeId !== undefined;
  if (host && auth.user.role !== 'admin') return jsonError('Only the host can assign another judge.', 403);

  const { provider, contest, error } = await getContestByParam((await params).id);
  if (!contest) return jsonError(error ?? 'Contest not found', 404);
  const result = await provider.contestants.setTeam(contest.id, judgeId ?? auth.user.uid, teamId,
    displayName || auth.user.displayName || 'Guest', host);
  if (!result.success) return jsonError(result.error?.replace(/^Error: /, '') ?? 'Could not update team.', 409);
  return jsonSuccess({ teamId });
}
