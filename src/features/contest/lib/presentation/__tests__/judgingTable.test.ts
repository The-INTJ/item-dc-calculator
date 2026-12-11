import { describe, expect, it } from 'vitest';
import type { Contest, Matchup } from '../../../contexts/contest/contestTypes';
import { buildJudgingTable } from '../judgingTable';

const table: Contest = { id: 'test', name: 'test', slug: 'test', scoringMode: 'simultaneous', judgingPhase: 'closed',
  contestants: ['A', 'B', 'C', 'D', 'E'].map((id) => ({ id, displayName: id })), voters: [] };
const cards = [[16, 2], [54, 9], [8, 1], [0, 0], [0, 3]].map(([sumScore, voteCount], i): Matchup => {
  const id = table.contestants[i].id;
  return { id, contestId: 'test', roundId: 'table', slotIndex: i, phase: 'scored',
    entries: [{ id, contestantId: id, matchupId: id, name: id, sumScore, voteCount }] };
});

describe('judging table standings', () => {
  it('ranks by average despite different numbers of votes, ties fairly and distinguishes zero from no votes', () => {
    const model = buildJudgingTable(table, cards);
    expect(model.final).toBe(true);
    expect(model.ballots).toBe(15);
    expect(model.rows.map(r => [r.title, r.rank, r.average])).toEqual([
      ['A', 1, 8], ['C', 1, 8], ['B', 3, 6], ['E', 4, 0], ['D', null, null],
    ]);
  });
  it('keeps registration order and withholds ranks until both realtime subscriptions reflect closure', () => {
    for (const model of [buildJudgingTable({ ...table, judgingPhase: 'open' }, cards),
      buildJudgingTable(table, cards.slice(1)), buildJudgingTable(table, [{ ...cards[0], phase: 'shake' }, ...cards.slice(1)])]) {
      expect(model.final).toBe(false);
      expect(model.rows.map(r => r.contestantId)).toEqual(['A', 'B', 'C', 'D', 'E']);
      expect(model.rows.every(r => r.rank === null)).toBe(true);
    }
  });
});
