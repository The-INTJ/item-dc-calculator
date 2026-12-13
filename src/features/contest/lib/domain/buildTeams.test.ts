import { describe, expect, it } from 'vitest';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { buildJudgingTable, judgingProgress } from '../presentation/judgingTable';
import { buildGingerbreadAwards } from '../presentation/gingerbreadAwards';
import { tableSelfVote } from './autoVote';
import { buildCredit, enforceTeamVote, ownTeamMessage, planTeamChange, teamFor, usesBuildTeams } from './buildTeams';
import { gingerbreadBirthday } from './gingerbreadBirthday';
import { planScorecardWrites } from './simultaneousJudging';

const party: Contest = {
  id: 'party', slug: 'party', name: 'Party', config: gingerbreadBirthday,
  scoringMode: 'simultaneous', judgingPhase: 'open', outsideJudgesOnly: true,
  contestants: [{ id: 'a', userId: 'ana', displayName: 'Ana' }, { id: 'b', userId: 'bo', displayName: 'Bo' }],
  voters: [
    { id: 'ana', role: 'competitor', displayName: 'Ana' },
    { id: 'bo', role: 'competitor', displayName: 'Bo' },
    { id: 'jay', role: 'voter', displayName: 'Jay', teamId: 'a' },
    { id: 'sam', role: 'voter', displayName: 'Sam' },
  ],
};

const card: Matchup = {
  id: 'table-a', contestId: 'party', roundId: 'table', slotIndex: 0, phase: 'shake',
  entries: [{ id: 'entry-a', contestantId: 'a', matchupId: 'table-a', name: 'Cabin', voteCount: 1, sumScore: 7,
    categoryTotals: { construction: 7, icing: 7, candy: 7, story: 7 } }],
};

describe('outside judging', () => {
  it('keeps the scoring rules of previous parties even when reopened', () => {
    const legacy = { ...party, outsideJudgesOnly: undefined };
    expect(usesBuildTeams(legacy)).toBe(false);
    expect(tableSelfVote(legacy, card, 'ana')?.breakdown).toEqual({ construction: 10, icing: 10, candy: 10, story: 10 });
    expect(usesBuildTeams({ ...legacy, judgingPhase: 'setup' })).toBe(true);
    expect(usesBuildTeams({ ...party, scoringMode: 'bracketed' })).toBe(false);
    expect(usesBuildTeams({ ...party, config: undefined })).toBe(false);
    expect(tableSelfVote(party, card, 'ana')).toBeUndefined();
  });

  it('rechecks the latest roster inside a vote transaction for both the baker and the helpers', () => {
    const snapshot = { id: party.id, data: () => ({ ...party }) };
    for (const id of ['ana', 'jay']) {
      expect(() => enforceTeamVote(snapshot, card.entries, id)).toThrow(ownTeamMessage);
    }
    for (const id of ['bo', 'sam']) {
      expect(() => enforceTeamVote(snapshot, card.entries, id)).not.toThrow();
    }
    expect(() => enforceTeamVote({ id: party.id, data: () => undefined }, card.entries, 'sam')).toThrow();
  });

  it('enrolls a helper once and targets only their new team’s existing score for withdrawal', () => {
    const setup: Contest = { ...party, judgingPhase: 'setup' };
    const join = planTeamChange(setup, 'guest', 'a', 'Guest', false);
    expect(join.withdrawVote).toBeUndefined();
    const next = { ...setup, ...join.updates };
    expect(buildCredit(next, party.contestants[0])).toBe('Ana & Jay & Guest');
    expect(planTeamChange(next, 'guest', 'a', 'Guest', false).updates).toBeUndefined();
    const late = planTeamChange(party, 'sam', 'a', 'Sam', false);
    expect(late.withdrawVote).toEqual({ userId: 'sam', matchupId: card.id, entryId: card.entries[0].id });
    expect(late.updates?.voters).toHaveLength(party.voters.length);
  });

  it('reserves corrections for the host and freezes the roster on close', () => {
    expect(() => planTeamChange(party, 'jay', 'b', '', false)).toThrow(/host/);
    expect(() => planTeamChange(party, 'jay', null, '', false)).toThrow(/host/);
    expect(() => planTeamChange(party, 'ana', 'b', '', true)).toThrow(/already/);
    expect(() => planTeamChange(party, 'sam', 'missing', '', false)).toThrow(/available/);
    expect(() => planTeamChange(party, 'stranger', 'a', '', true)).toThrow(/not found/);
    expect(() => planTeamChange({ ...party, judgingPhase: 'closed' }, 'jay', null, '', true)).toThrow(/closed/);
    const move = planTeamChange(party, 'jay', 'b', '', true);
    expect(move.withdrawVote?.entryId).toBe('entry-b');
    const release = planTeamChange(party, 'jay', null, '', true);
    expect(release.withdrawVote).toBeUndefined();
    expect(teamFor({ ...party, ...release.updates }, 'jay')).toBeUndefined();
    for (const userId of ['ana', 'jay']) {
      const contestants = [...party.contestants, { id: 'c', displayName: 'New', userId }];
      expect(() => planScorecardWrites(party, { contestants })).toThrow(/only one team/);
    }
  });

  it('counts eligible pairs for progress and only actual votes for awards, even if a baker leaves', () => {
    const { rows, ballots } = buildJudgingTable(party, [card]);
    expect(rows.map(row => row.teamSize)).toEqual([2, 1]);
    expect(judgingProgress(party, rows)).toMatchObject({ judges: 4, expected: 5 });
    expect(ballots).toBe(1);
    const empty = { id: 'entry-b', contestantId: 'b', matchupId: 'table-b', name: 'Barn', voteCount: 0, sumScore: 0 };
    const awards = buildGingerbreadAwards(party, { entries: [...card.entries, empty], finalistIds: [] });
    expect(awards.podium).toHaveLength(1);
    expect(awards.podium[0]).toMatchObject({ name: 'Cabin', overall: 7, baker: 'Ana & Jay' });
    expect(awards.categories.every(category => category.winner?.name === 'Cabin')).toBe(true);
  });
});
