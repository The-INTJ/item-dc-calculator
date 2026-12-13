import type { Contest, Contestant, Voter } from '../../contexts/contest/contestTypes';
import { normalizeContest } from './normalizeContest';
import { tableIds } from './simultaneousJudging';

export const ownTeamMessage = 'Only judges outside this team can score its build.';

/** Read the contest inside the vote transaction so a concurrent join cannot leave a vote behind. */
export function enforceTeamVote(roster: { id: string; data(): Record<string, unknown> | undefined } | undefined,
  entries: { contestantId: string }[], userId: string) {
  if (!roster) return;
  const data = roster.data();
  if (!data) throw new Error('Contest not found.');
  if (isTeamVote(normalizeContest(roster.id, data), entries, userId)) throw new Error(ownTeamMessage);
}

export function isTeamVote(contest: Contest, entries: { contestantId: string }[], userId: string) {
  const team = teamFor(contest, userId);
  return !!team && entries.some(entry => entry.contestantId === team.id);
}

export function usesBuildTeams(contest: Contest) {
  return contest.scoringMode === 'simultaneous' && contest.config?.theme === 'gingerbread' &&
    ((contest.judgingPhase ?? 'setup') === 'setup' || contest.outsideJudgesOnly === true);
}

export function teamFor(contest: Contest, userId: string | null) {
  if (!userId || !usesBuildTeams(contest)) return undefined;
  const teamId = contest.voters.find(voter => voter.id === userId)?.teamId;
  return contest.contestants.find(baker => baker.userId === userId || baker.id === teamId);
}

export function buildCredit(contest: Contest, baker: Contestant) {
  if (!usesBuildTeams(contest)) return baker.displayName;
  const helpers = contest.voters.filter(judge => judge.teamId === baker.id);
  return [baker.displayName, ...helpers.map(judge => judge.displayName)].join(' & ');
}

/** A judge may declare a team once. Only the host can correct or release them. */
export function planTeamChange(contest: Contest, judgeId: string, teamId: string | null, name: string, host: boolean) {
  if (!usesBuildTeams(contest)) throw new Error('Teams are available at new gingerbread judging tables.');
  if (contest.judgingPhase === 'closed') throw new Error('Judging is closed.');
  const target = contest.contestants.find(baker => baker.id === teamId);
  if (teamId !== null && !target) throw new Error('That build is no longer available.');
  if (contest.contestants.some(baker => baker.userId === judgeId)) throw new Error('You already have a build.');
  const existing = contest.voters.find(voter => voter.id === judgeId);
  if (host && !existing) throw new Error('Judge not found.');
  const previous = teamFor(contest, judgeId);
  if (!host && (!target || (previous && previous.id !== target.id))) {
    throw new Error('Ask the host to change your team.');
  }
  if (existing && existing.teamId === target?.id) return { value: undefined };

  const judge: Voter = existing ? { ...existing } : { id: judgeId, displayName: name, role: 'voter' };
  if (target) judge.teamId = target.id;
  else delete judge.teamId;
  const voters = existing ? contest.voters.map(v => v.id === judgeId ? judge : v) : [...contest.voters, judge];

  // Withdraw only this judge's conflicting ballot in the same transaction as the roster change.
  const withdrawVote = target && contest.judgingPhase === 'open'
    ? { userId: judgeId, ...tableIds(target.id) } : undefined;
  return { value: undefined, updates: { voters }, withdrawVote };
}
