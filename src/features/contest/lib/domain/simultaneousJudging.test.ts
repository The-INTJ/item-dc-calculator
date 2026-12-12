import { describe, expect, it } from 'vitest';
import type { Contest, Contestant } from '../../contexts/contest/contestTypes';
import { canChooseScoringMode, contestFormatLabel, planScorecardWrites } from './simultaneousJudging';

const a: Contestant = { id: 'a', displayName: 'Alex' };
const b: Contestant = { id: 'b', displayName: 'Bo' };
const empty: Contest = { id: 'party', name: 'Party', slug: 'party', contestants: [], voters: [] };
const table: Contest = { ...empty, scoringMode: 'simultaneous', contestants: [a] };

describe('simultaneous contest lifecycle', () => {
  it('keeps unmarked contests bracketed and allows a choice during setup', () => {
    expect(contestFormatLabel(empty)).toBe('0 rounds');
    expect(planScorecardWrites(empty, { contestants: [a, b] })).toEqual([]);
    expect(canChooseScoringMode(empty)).toBe(true);
    expect(planScorecardWrites(empty, { scoringMode: 'simultaneous' })).toEqual([]);
    expect(() => planScorecardWrites(empty, { judgingPhase: 'open' })).toThrow();
    expect(() => planScorecardWrites({ ...empty, rounds: [{ id: 'first', name: 'First' }] },
      { scoringMode: 'simultaneous' })).toThrow();
  });
  it('creates one stable card per registration and no duplicate on retry', () => {
    const writes = planScorecardWrites(table, { contestants: [a, b] });
    expect(writes).toEqual([{ kind: 'add', card: { id: 'table-b', contestId: 'party', roundId: 'table', slotIndex: 1,
      phase: 'set', entries: [{ id: 'entry-b', matchupId: 'table-b', contestantId: 'b', name: '', sumScore: 0, voteCount: 0 }] } }]);
    expect(planScorecardWrites({ ...table, contestants: [a, b] }, { contestants: [a, b] })).toEqual([]);
    expect(planScorecardWrites(table, { contestants: [] })).toEqual([{ kind: 'remove', id: 'table-a' }]);
  });
  it('opens, closes, and reopens every existing card without rewriting its votes or name', () => {
    for (const [from, to, phase] of [['setup', 'open', 'shake'], ['open', 'closed', 'scored'], ['closed', 'open', 'shake']] as const) {
      const contest = { ...table, contestants: [a, b], judgingPhase: from };
      expect(planScorecardWrites(contest, { judgingPhase: to })).toEqual([
        { kind: 'phase', id: 'table-a', phase }, { kind: 'phase', id: 'table-b', phase },
      ]);
      expect(planScorecardWrites({ ...contest, judgingPhase: to }, { judgingPhase: to })).toEqual([]);
    }
  });
  it('allows a late arrival while open and protects scored entries and completed results', () => {
    const open: Contest = { ...table, judgingPhase: 'open' };
    expect(planScorecardWrites(open, { contestants: [a, b] })[0]).toMatchObject({ kind: 'add', card: { phase: 'shake' } });
    expect(() => planScorecardWrites(open, { contestants: [] })).toThrow();
    expect(() => planScorecardWrites(open, { scoringMode: 'bracketed' })).toThrow();
    expect(() => planScorecardWrites(open, { judgingPhase: 'setup' })).toThrow();
    expect(() => planScorecardWrites({ ...open, judgingPhase: 'closed' }, { contestants: [a, b] })).toThrow();
    expect(() => planScorecardWrites({ ...table, contestants: [] }, { judgingPhase: 'open' })).toThrow();
    expect(() => planScorecardWrites(table, { judgingPhase: 'closed' })).toThrow();
  });
});
