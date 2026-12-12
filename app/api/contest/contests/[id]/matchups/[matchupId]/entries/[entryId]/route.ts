import { fromProviderResult, jsonError, parseBody } from '../../../../../../_lib/http';
import { getContestByParam } from '@/contest/lib/backend/serverProvider';
import { requireAuth } from '../../../../../../_lib/requireAuth';
import { SetMatchupEntryNameBodySchema } from '@/contest/lib/schemas';
import { getRoundById } from '@/contest/lib/domain/contestGetters';

interface RouteParams {
  params: Promise<{ id: string; matchupId: string; entryId: string }>;
}

/**
 * PUT /api/contest/contests/{id}/matchups/{matchupId}/entries/{entryId}
 *
 * Updates a contestant's entry details or build progress. Only the owning
 * contestant or an admin can edit the entry.
 */
export async function PUT(request: Request, { params }: RouteParams) {
  const auth = await requireAuth(request);
  if (auth.response) {
    return auth.response;
  }

  const { id: contestParam, matchupId, entryId } = await params;
  const { provider, contest, error } = await getContestByParam(contestParam);
  if (!contest) {
    return jsonError(error ?? 'Contest not found', 404);
  }

  const body = await parseBody(request, SetMatchupEntryNameBodySchema);
  if (!body.ok) {
    return body.response;
  }

  const matchupResult = await provider.matchups.getById(contest.id, matchupId);
  if (!matchupResult.success || !matchupResult.data) {
    return jsonError(matchupResult.error ?? 'Matchup not found', 404);
  }

  const matchup = matchupResult.data;
  const entry = matchup.entries.find((e) => e.id === entryId);
  if (!entry) {
    return jsonError('Entry not found on matchup', 404);
  }

  const isAdmin = auth.user.role === 'admin';
  const owningContestant = contest.contestants.find((c) => c.id === entry.contestantId);
  const isOwner = owningContestant?.userId === auth.user.uid;

  if (!isAdmin && !isOwner) {
    return jsonError('Only the contestant or an admin can edit this entry', 403);
  }

  if (body.data.buildStatus !== undefined) {
    if (contest.config?.theme !== 'gingerbread') return jsonError('Only gingerbread builds have a build status.');
    const round = getRoundById(contest, matchup.roundId);
    if (matchup.phase === 'scored' || contest.judgingPhase === 'closed' || round?.adminOverride === 'closed') {
      return jsonError('Judging is closed.', 409);
    }
  }

  const result = await provider.matchups.setEntryName(contest.id, matchupId, entryId, body.data);
  return fromProviderResult(result, { failureStatus: 400 });
}
