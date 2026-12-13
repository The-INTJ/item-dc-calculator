import { jsonError, jsonSuccess, parseBody } from '../../../_lib/http';
import { getContestByParam } from '@/contest/lib/backend/serverProvider';
import { tableSelfVote } from '@/contest/lib/domain/autoVote';
import { isTeamVote, ownTeamMessage } from '@/contest/lib/domain/buildTeams';
import { requireAuth } from '../../../_lib/requireAuth';
import { SubmitScoreBodySchema } from '@/contest/lib/schemas';
import { MATCHUP_CLOSED, SCORE_INVALID } from '@/contest/lib/domain/errorCodes';
import { harnessLog } from '@/lib/diagnostics/harnessLog';
import { normalizeAgainstConfig, resolveBreakdownUpdates } from './score-submission';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const { provider, contest, error } = await getContestByParam(id);
  if (!contest) {
    return jsonError(error ?? 'Contest not found', 404);
  }

  const url = new URL(request.url);
  const entryId = url.searchParams.get('entryId');
  const userId = url.searchParams.get('userId');

  if (entryId) {
    const result = await provider.scores.listByEntry(contest.id, entryId);
    if (!result.success || !result.data) {
      return jsonError(result.error ?? 'Scores not found', 404);
    }

    const filtered = userId ? result.data.filter((score) => score.userId === userId) : result.data;
    return jsonSuccess({ scores: filtered });
  }

  if (userId) {
    const result = await provider.scores.listByUser(contest.id, userId);
    if (!result.success || !result.data) {
      return jsonError(result.error ?? 'Scores not found', 404);
    }

    return jsonSuccess({ scores: result.data });
  }

  return jsonSuccess({ scores: [] });
}

export async function POST(request: Request, { params }: RouteParams) {
  const auth = await requireAuth(request);
  if (auth.response) return auth.response;

  const { id } = await params;
  const { provider, contest, error } = await getContestByParam(id);
  if (!contest) {
    return jsonError(error ?? 'Contest not found', 404);
  }

  const bodyResult = await parseBody(request, SubmitScoreBodySchema);
  if (!bodyResult.ok) return bodyResult.response;

  const body = bodyResult.data;
  const entryId = body.entryId.trim();
  const matchupId = body.matchupId.trim();
  const userId = auth.user.uid;

  if (!entryId || !matchupId) return jsonError('entryId and matchupId are required.', 400);

  const matchupResult = await provider.matchups.getById(contest.id, matchupId);
  if (!matchupResult.success || !matchupResult.data) {
    return jsonError(matchupResult.error ?? 'Matchup not found.', 404);
  }
  const matchup = matchupResult.data;
  if (isTeamVote(contest, matchup.entries, userId)) return jsonError(ownTeamMessage, 403);
  if (matchup.phase !== 'shake') {
    harnessLog({
      domain: 'voting',
      event: 'phase.guard.rejected',
      level: 'warn',
      data: { contestId: contest.id, matchupId, currentPhase: matchup.phase, userId },
    });
    return jsonError('Matchup is not open for scoring.', 409, MATCHUP_CLOSED);
  }
  if (!matchup.entries.some((e) => e.id === entryId)) {
    return jsonError('Entry is not part of this matchup.', 400);
  }

  if (!contest.voters?.some((voter) => voter.id === userId)) {
    const joined = await provider.voters.create(contest.id, {
      id: userId,
      displayName: body.userName?.trim() || auth.user.displayName || 'Guest',
      role: body.userRole ?? auth.user.role ?? 'voter',
    });
    if (!joined.success) return jsonError(joined.error ?? 'Could not add voter', 500);
  }

  const updates = resolveBreakdownUpdates(body);
  if ('error' in updates) {
    return jsonError(updates.error, 400);
  }

  const normalized = await normalizeAgainstConfig({
    provider,
    contest,
    matchupId,
    entryId,
    userId,
    updates: updates.breakdown,
  });
  if ('error' in normalized) {
    harnessLog({
      domain: 'voting',
      event: 'validation.rejected',
      level: 'warn',
      data: { contestId: contest.id, matchupId, entryId, userId, message: normalized.error },
    });
    return jsonError(normalized.error, 400, SCORE_INVALID);
  }

  const submitResult = await provider.scores.submit(contest.id, {
    entryId,
    userId,
    matchupId,
    breakdown: tableSelfVote(contest, matchup, userId)?.breakdown ?? normalized.breakdown,
    ...(body.notes ? { notes: body.notes } : {}),
  });

  if (!submitResult.success || !submitResult.data) {
    const message = submitResult.error ?? 'Failed to submit score';
    if (message.includes(ownTeamMessage)) return jsonError(ownTeamMessage, 403);
    if (/not open for scoring/i.test(message)) return jsonError('Judging is closed.', 409, MATCHUP_CLOSED);
    const status = message.startsWith('Validation:') ? 400 : 500;
    return jsonError(message, status);
  }

  return jsonSuccess(submitResult.data);
}
